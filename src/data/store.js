/* Opslag: lokaal eerst, daarna naar de gedeelde databank. */
import { COLLECTIONS, GROUP, OWN_SITE, STORAGE, USE_CLOUD } from '../config.js';
import { clone } from '../lib/objects.js';
import { readLocal, writeLocal } from '../lib/storage.js';
import { accessKey, locked, setAccessKey } from './access.js';
import { createCloudDb } from './cloud.js';
import { normalize } from './normalize.js';
import { applyOps, diff } from './patch.js';

/** Wat je ziet. Lezen mag overal, schrijven gaat via put en remove. */
export const data = { players: {}, games: {}, sessions: {} };
/* gaat omhoog bij elke wijziging van data */
let revision = 0;

/** Onthoudt iets dat uit data berekend is tot data verandert. */
export function derived(compute) {
  let value, computedAt = -1;
  return () => {
    if (computedAt !== revision) {
      value = compute();
      computedAt = revision;
    }
    return value;
  };
}

/* De laatst bevestigde versie, als tekst. Het verschil met data is wat nog weg moet; dirty zegt welke documenten. */
const confirmed = {};
const dirty = {};
const snapshots = {};
let db = null, busy = false, inFlight = '', retryTimer, status = 'wait';

/* Het scherm haakt hier in; de opslag kent het scherm niet. */
const hooks = { changed() {}, sessionsSynced() {}, statusChanged() {}, lockedOut() {} };
export const onStore = handlers => Object.assign(hooks, handlers);

const keyOf = (collection, id) => `${collection}/${id}`;
const confirmedDoc = key => (confirmed[key] ? JSON.parse(confirmed[key]) : {});

/* ---------- lokaal ---------- */
function load() {
  try {
    const saved = JSON.parse(readLocal(STORAGE.data));
    if (!saved) return;
    Object.assign(data, saved.S);
    Object.assign(dirty, saved.dirty);
    for (const c of COLLECTIONS) {
      for (const id in data[c]) {
        const key = keyOf(c, id);
        confirmed[key] = dirty[key] ? saved.B?.[key] : JSON.stringify(data[c][id]);
        normalize(c, data[c][id]);
      }
    }
  } catch {}
}

function persist() {
  const unsent = {};
  for (const key in dirty) if (confirmed[key]) unsent[key] = confirmed[key];
  writeLocal(STORAGE.data, JSON.stringify({ S: data, dirty, B: unsent }));
}

/** Bewaart wat al in data is aangepast enkel op het toestel, voor wie nog aan het typen is. */
export function saveLocally(collection, id) {
  revision++;
  dirty[keyOf(collection, id)] = 1;
  persist();
}

/** Bewaart documenten, elk als [collection, id, doc], op het toestel en in de databank. */
export function putAll(entries) {
  for (const [collection, id, doc] of entries) {
    doc.u = Math.max(Date.now(), (doc.u || 0) + 1);
    data[collection][id] = doc;
    dirty[keyOf(collection, id)] = 1;
  }
  revision++;
  persist();
  flush();
}
export const put = (collection, id, doc) => putAll([[collection, id, doc]]);

export function remove(collection, id) {
  delete data[collection][id];
  saveLocally(collection, id);
  flush();
}

/* ---------- versturen ---------- */
const NO_RETRY = ['revoked', 'not_granted', 'invalid_argument'];

export async function flush() {
  if (!db || busy) return;
  busy = true;
  clearTimeout(retryTimer);
  const current = db;
  for (let key; (key = Object.keys(dirty)[0]); ) {
    inFlight = key;
    try {
      await send(current, key);
      if (current !== db) break;
    } catch (e) {
      if (current === db) {
        setStatus('bad');
        if (!NO_RETRY.includes(e?.code)) retryTimer = setTimeout(flush, 10000);
      }
      break;
    }
  }
  inFlight = '';
  busy = false;
  if (current !== db) return flush();
  /* verse stand, niet de vorige: daarin ontbreekt wat net verstuurd is */
  if (db.emit) db.emit();
  else COLLECTIONS.forEach(ingest);
}

async function send(current, key) {
  const [c, id] = key.split('/'), sent = data[c][id] && clone(data[c][id]);
  let received = sent;
  if (current.patch) received = await current.patch(key, sent ? diff(confirmedDoc(key), sent) : null);
  else if (sent) await current.doc(key).set(sent);
  else await current.doc(key).delete();
  if (current !== db) return;

  /* wat er tijdens het versturen veranderde, komt er weer bovenop */
  const now = data[c][id], newer = now && sent ? diff(sent, now) : [], removed = !!sent && !now;
  if (received) {
    confirmed[key] = JSON.stringify(received);
    if (!removed) data[c][id] = normalize(c, applyOps(received, newer));
  } else {
    delete confirmed[key];
    delete data[c][id];
  }
  if (!newer.length && !removed) delete dirty[key];
  revision++;
  persist();
  setStatus('ok');
  if (sent && (!received || diff(sent, received).length)) hooks.changed();
}

/* ---------- ontvangen ---------- */
/** Neemt over wat anderen deden en legt eigen, nog niet verstuurde wijzigingen er weer bovenop. */
function ingest(c) {
  const snapshot = snapshots[c];
  if (!snapshot) return;
  const docs = data[c], present = new Set(), complete = !snapshot.metadata.fromCache;
  let changed = false;

  for (const d of snapshot.docs) {
    const key = keyOf(c, d.id), local = docs[d.id], remote = d.data();
    present.add(d.id);
    if (key === inFlight) continue;
    const text = JSON.stringify(remote);
    if (text === confirmed[key]) continue;
    if (!db?.patch && local && (remote.u || 0) < (local.u || 0)) continue;
    if (dirty[key]) {
      if (!complete) continue;
      if (local) docs[d.id] = normalize(c, applyOps(remote, diff(confirmedDoc(key), local)));
    } else {
      docs[d.id] = normalize(c, clone(remote));
    }
    confirmed[key] = text;
    changed = true;
  }

  if (complete) {
    setStatus('ok');
    for (const id in docs) {
      const key = keyOf(c, id);
      if (present.has(id) || key === inFlight || dirty[key]) continue;
      if (!db?.patch && Date.now() - (docs[id].u || 0) <= 15000) continue;
      delete docs[id];
      delete confirmed[key];
      changed = true;
    }
  }
  if (changed) {
    revision++;
    persist();
    hooks.changed();
  }
}

/* ---------- verbinding ---------- */
function setStatus(next) {
  if (status === next) return;
  status = next;
  hooks.statusChanged();
}

export function statusText() {
  if (status === 'ok') return 'Alles bewaard';
  if (status === 'wait') return 'Verbinden…';
  return OWN_SITE && !USE_CLOUD ? 'Bewaard op dit toestel' : 'Geen verbinding. Scores worden later verstuurd.';
}

/** Eerste keer met de code: spellen die al op dit toestel stonden, gaan mee naar de gedeelde scores. */
function enlistLocalScores() {
  if (readLocal(STORAGE.enlisted) || !writeLocal(STORAGE.enlisted, '1')) return;
  for (const c of COLLECTIONS) {
    for (const id in data[c]) {
      const key = keyOf(c, id);
      dirty[key] = 1;
      delete confirmed[key];
    }
  }
  persist();
}

function openCloudDb() {
  return createCloudDb({
    credentials: () => ({ p_key: accessKey, p_group: GROUP }),
    onError: () => setStatus('bad'),
    onRejected() {
      if (!accessKey) return;
      setAccessKey(null);
      hooks.lockedOut();
    },
  });
}

export async function connect() {
  if (locked()) return;
  if (OWN_SITE) {
    db?.stop();
    db = null;
    if (USE_CLOUD) {
      enlistLocalScores();
      db = openCloudDb();
    }
  } else {
    try {
      db = await window.claude?.use?.('db');
    } catch {}
  }
  if (!db) return setStatus('bad');

  const current = db;
  for (const c of COLLECTIONS) {
    current.collection(c).onSnapshot(
      snapshot => {
        if (current !== db) return;
        snapshots[c] = snapshot;
        ingest(c);
        if (c === 'sessions') hooks.sessionsSynced();
      },
      () => setStatus('bad'),
    );
  }
  flush();
}

/** Meteen ophalen in plaats van op de volgende beurt te wachten. */
export const refresh = () => db?.pull?.();

load();
