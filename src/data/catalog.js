import { BUILTIN } from '../games/index.js';
import { byName, clone } from '../lib/objects.js';
import { data } from './store.js';

/** De vaste spellen met hun aanpassingen, daarna de eigen spellen op naam. */
export function allGames() {
  const builtin = Object.entries(BUILTIN).map(([id, g]) => ({ ...clone(g), ...data.games[id], id, type: g.type }));
  const custom = Object.entries(data.games).filter(([id]) => !BUILTIN[id]).map(([id, g]) => ({ ...g, id }));
  return [...builtin, ...custom.sort(byName)];
}
export const findGame = id => allGames().find(g => g.id === id);

/** Lopende spellen als [id, spel], het nieuwste eerst. */
export const openSessions = () => sessionEntries(s => !s.done);
/** Spellen als [id, spel], het nieuwste eerst. */
export const sessionEntries = filter =>
  Object.entries(data.sessions).filter(([, s]) => filter(s)).sort((a, b) => b[1].start - a[1].start);
