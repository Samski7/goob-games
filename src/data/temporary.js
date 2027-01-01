/* Games: spellen die na het afronden gewist worden. Ze staan enkel op dit toestel, los van data in store.js:
   niets hiervan gaat naar de databank, de historiek, het klassement of de reservekopie. */
import { STORAGE } from '../config.js';
import { readLocal, writeLocal } from '../lib/storage.js';
import { normalize } from './normalize.js';

/** Zelfde vorm als data in store.js. */
export const temporary = { players: {}, games: {}, sessions: {} };

function load() {
  try {
    const saved = JSON.parse(readLocal(STORAGE.temporary));
    for (const c in temporary) {
      for (const [id, doc] of Object.entries(saved?.[c] ?? {})) temporary[c][id] = normalize(c, doc);
    }
  } catch {}
}

/** Enkel een lopend spel staat op het toestel. Is er geen, dan blijft er niets staan, ook geen namen. */
function persist() {
  const open = Object.entries(temporary.sessions).filter(([, s]) => !s.done);
  if (!open.length) return writeLocal(STORAGE.temporary, null);
  const playing = new Set(open.flatMap(([, s]) => s.players));
  const players = Object.entries(temporary.players).filter(([id]) => playing.has(id));
  writeLocal(STORAGE.temporary, JSON.stringify({
    players: Object.fromEntries(players), games: temporary.games, sessions: Object.fromEntries(open),
  }));
}

export function putTemporary(collection, id, doc) {
  temporary[collection][id] = doc;
  persist();
}

export function removeTemporary(collection, id) {
  delete temporary[collection][id];
  if (collection === 'sessions') forgetUnused();
  persist();
}

/** Vergeet wie in geen enkel spel meer zit, en zonder spellen ook de aangepaste regels. */
function forgetUnused() {
  const sessions = Object.values(temporary.sessions);
  for (const p in temporary.players) if (!sessions.some(s => s.players.includes(p))) delete temporary.players[p];
  if (!sessions.length) for (const id in temporary.games) delete temporary.games[id];
}

/** Vergeet de afgeronde spellen, behalve dat met dit nummer: daarvan staat de uitslag nog op het scherm. */
export function forgetFinished(exceptId) {
  const finished = Object.keys(temporary.sessions).filter(id => temporary.sessions[id].done && id !== exceptId);
  for (const id of finished) removeTemporary('sessions', id);
}

/** Wie Games verlaat zonder te beginnen, laat ook geen namen achter. */
export function leaveTemporary() {
  forgetFinished();
  forgetUnused();
}

load();
