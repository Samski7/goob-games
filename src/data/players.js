/* Scores hangen aan een vast spelersnummer, nooit aan een naam. Maakten twee gsm's los van elkaar dezelfde
   naam aan, dan is dat één persoon: canon() geeft voor al die nummers hetzelfde, oudste nummer terug. */
import { winners } from '../games/index.js';
import { data, derived, put } from './store.js';
import { temporary } from './temporary.js';

export const cleanName = name => String(name || '').normalize('NFC').trim().replace(/\s+/g, ' ');
const nameKey = name => cleanName(name).toLowerCase();

const canonicalIds = derived(() => {
  const ids = {}, firstByName = {};
  for (const id of Object.keys(data.players).sort()) {
    ids[id] = firstByName[nameKey(data.players[id].name)] ??= id;
  }
  return ids;
});
export const canon = p => canonicalIds()[p] || p;

/** Past elk nummer van deze persoon aan. */
export function updatePlayer(id, change) {
  for (const p of Object.keys(data.players).filter(p => canon(p) === id)) {
    const player = data.players[p];
    change(player);
    put('players', p, player);
  }
}

/** Het nummer van wie deze naam al heeft. */
export function findByName(name, players = data.players) {
  const key = nameKey(name), id = Object.keys(players).find(p => nameKey(players[p].name) === key);
  return id && canon(id);
}

export const playedIn = (s, id) => s.players.some(p => canon(p) === id);

/** Iedereen die niet is weggehaald: { id, name, played, won, last }. Een nieuwe lijst, dus sorteren mag. */
export const people = () => [...activePeople()];

const activePeople = derived(() => {
  const found = {};
  for (const id in data.players) {
    const c = canon(id);
    const person = (found[c] ??= { id: c, name: data.players[c].name, active: false, played: 0, won: 0, last: 0 });
    if (!data.players[id].off) person.active = true;
  }
  for (const s of Object.values(data.sessions)) {
    const won = s.done ? winners(s).map(canon) : [];
    for (const c of new Set(s.players.map(canon))) {
      const person = found[c];
      if (!person) continue;
      person.last = Math.max(person.last, s.start);
      if (!s.done) continue;
      person.played++;
      if (won.includes(c)) person.won++;
    }
  }
  return Object.values(found).filter(person => person.active);
});

export const nameOf = (p, s) =>
  data.players[canon(p)]?.name ||
  temporary.players[p]?.name ||
  s?.names[p] ||
  Object.values(data.sessions).find(x => x.names[p])?.names[p] ||
  'Iemand';
export const colorOf = p => data.players[canon(p)]?.color || temporary.players[p]?.color || '#74545b';
