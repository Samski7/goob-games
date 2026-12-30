/* Reservekopie bewaren en terugzetten */
import { COLLECTIONS } from '../config.js';
import { normalize } from '../data/normalize.js';
import { data, putAll } from '../data/store.js';
import { $ } from '../lib/dom.js';
import { plural } from '../lib/format.js';
import { isObject } from '../lib/objects.js';
import { errorBox } from './components.js';
import { draw } from './render.js';

/* Niet wijzigen: oude kopieën moeten leesbaar blijven. */
const APP = 'drankspellen';

export async function saveBackup() {
  const now = new Date(), pad = n => String(n).padStart(2, '0');
  const name = `goob-games-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
  const file = new File([JSON.stringify({ app: APP, v: 1, at: Date.now(), S: data })], name, { type: 'application/json' });

  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

/** Voegt toe wat er nog niet is; wat al bestaat, blijft zoals het is. */
export async function restoreBackup(file) {
  let backup;
  try {
    backup = JSON.parse(await file.text());
  } catch {}
  if (backup?.app !== APP || !isObject(backup.S)) {
    $('#bmsg').innerHTML = errorBox('Geen geldige kopie.', 'Niet gelukt.');
    return;
  }
  const added = { players: 0, games: 0, sessions: 0 }, entries = [];
  for (const c of COLLECTIONS) {
    for (const [id, doc] of Object.entries(isObject(backup.S[c]) ? backup.S[c] : {})) {
      if (!/^[a-z0-9]{1,40}$/.test(id) || !isObject(doc) || Object.hasOwn(data[c], id)) continue;
      entries.push([c, id, normalize(c, doc)]);
      added[c]++;
    }
  }
  if (entries.length) putAll(entries);
  draw();
  const text = entries.length
    ? `Toegevoegd: ${plural(added.sessions, 'spel', 'spellen')}, ${plural(added.players, 'speler', 'spelers')}.`
    : 'Alles stond er al.';
  $('#bmsg').innerHTML = `<p class="info">${text}</p>`;
}
