/* Wiezen: 4 spelers per ronde, 13 slagen. Met 5 slaat er elke ronde iemand over (round.out). */
import { isNum } from '../lib/objects.js';
import { pointsWithDefaults } from './points.js';

export const WIEZEN = {
  id: 'wz', name: 'Wiezen', type: 'wiez', unit: 'punten', high: true, target: 0, color: '#0b6b4a',
  v: { vm: 2, tr: 2, al: 3, ab: 5, mi: 7, om: 14, ss: 25, x: 1 },
};

/**
 * name, short = naam en afkorting; players = met hoeveel ze spelen; need = slagen nodig;
 * extra = extra punten per slag erboven of eronder; multi = iedereen kan apart meedoen (miserie).
 */
export const CONTRACTS = {
  vm: { name: 'Vragen en meegaan', short: 'VM', players: 2, need: 8, extra: true },
  tr: { name: 'Troel', short: 'TR', players: 2, need: 8, extra: true },
  al: { name: 'Alleen gaan', short: 'AL', players: 1, need: 5, extra: true },
  ab: { name: 'Abondance', short: 'AB', players: 1, need: 9 },
  mi: { name: 'Miserie', short: 'MI', multi: true },
  om: { name: 'Open miserie', short: 'OM', multi: true },
  ss: { name: 'Solo slim', short: 'SS', players: 1, need: 13 },
};

export const wiezPoints = pointsWithDefaults(WIEZEN.v);

export const activePlayers = (s, r) => (s.players.length > 4 ? s.players.filter(p => p !== r.out) : s.players);

/** Wie het spel speelt; de anderen zijn tegenspelers. */
export const declarersOf = (s, r) => activePlayers(s, r).filter(p => r.who?.[p]);

/** Wat de spelers winnen, verliezen de tegenspelers samen; alles samen is altijd 0. */
export function wiezScores(s, r) {
  const scores = Object.fromEntries(s.players.map(p => [p, 0]));
  const contract = CONTRACTS[r.c];
  if (!contract) return scores;
  const active = activePlayers(s, r), declarers = declarersOf(s, r);
  const base = wiezPoints(s.game, r.c);

  if (contract.multi) {
    for (const declarer of declarers) {
      if (typeof r.ok?.[declarer] !== 'boolean') continue;
      const points = r.ok[declarer] ? base : -base;
      for (const p of active) scores[p] += p === declarer ? 3 * points : -points;
    }
    return scores;
  }

  if (declarers.length !== contract.players || !isNum(r.t)) return scores;
  const difference = r.t - contract.need;
  const extra = (contract.extra ? wiezPoints(s.game, 'x') : 0) * Math.abs(difference);
  let points = difference >= 0 ? base + extra : -(base + extra);
  if (contract.players === 2 && r.t === 13) points *= 2;
  for (const p of active) {
    scores[p] = declarers.includes(p) ? (points * (4 - contract.players)) / contract.players : -points;
  }
  return scores;
}

/** Wat er nog ontbreekt, of een lege tekst als de ronde klaar is. */
export function wiezMissing(s, c) {
  const contract = CONTRACTS[c.c];
  if (!contract) return 'Kies wat er gespeeld wordt';
  const declarers = declarersOf(s, c);
  if (contract.multi) {
    if (!declarers.length) return 'Kies wie miserie speelt';
    return declarers.some(p => typeof c.ok?.[p] !== 'boolean') ? 'Gelukt of mislukt?' : '';
  }
  if (declarers.length !== contract.players) return contract.players === 2 ? 'Kies 2 spelers' : 'Kies 1 speler';
  return isNum(c.t) ? '' : 'Hoeveel slagen?';
}

export const wiez = {
  label: '4 of 5 spelers',
  seats: [4, 5],
  alwaysPoints: true,
  score: (s, r, p) => wiezScores(s, r)[p],
  newRound: s => ({
    who: {},
    ok: {},
    ...(s.players.length > 4 ? { out: s.players[s.rounds.length % s.players.length] } : {}),
  }),
  isComplete: (s, c) => !wiezMissing(s, c),
  roundTag: r => CONTRACTS[r.c]?.short,
};
