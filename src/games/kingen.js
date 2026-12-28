/* Kingen: 4 spelers, 13 slagen. Elk minspel komt 1 keer, troef 4 keer. */
import { isNum, sum } from '../lib/objects.js';
import { plural } from '../lib/format.js';
import { pointsWithDefaults } from './points.js';

export const KINGEN = {
  id: 'kg', name: 'Kingen', type: 'king', unit: 'punten', high: true, target: 0, color: '#c2410c',
  v: { sl: 4, ha: 4, hb: 6, da: 12, hk: 40, ls: 10, tf: 5 },
};

/** count = hoeveel er te verdelen zijn; unit = [enkelvoud, meervoud]; plus = levert punten op; times = hoe vaak het komt. */
export const DEALS = {
  sl: { name: 'Geen slagen', short: 'Slagen', count: 13, unit: ['slag', 'slagen'], times: 1 },
  ha: { name: 'Geen harten', short: 'Harten', count: 13, unit: ['harten', 'harten'], times: 1 },
  hb: { name: 'Geen heren en boeren', short: 'H+B', count: 8, unit: ['heer of boer', 'heren en boeren'], times: 1 },
  da: { name: 'Geen dames', short: 'Dames', count: 4, unit: ['dame', 'dames'], times: 1 },
  hk: { name: 'Geen hartenheer', short: 'King', count: 1, unit: ['hartenheer', 'hartenheer'], times: 1 },
  ls: { name: 'Geen 7de en laatste slag', short: '7+13', count: 2, unit: ['slag', 'slagen'], times: 1 },
  tf: { name: 'Troef', short: 'Troef', count: 13, unit: ['slag', 'slagen'], times: 4, plus: true },
};
export const KING_ROUNDS = Object.values(DEALS).reduce((n, deal) => n + deal.times, 0);

export const kingPoints = pointsWithDefaults(KINGEN.v);

export function kingScore(s, r, p) {
  const deal = DEALS[r.k];
  if (!deal || !isNum(r.n?.[p])) return 0;
  return (deal.plus ? 1 : -1) * kingPoints(s.game, r.k) * r.n[p];
}

/** Hoe vaak elk spel nog mag; een ronde die je verbetert, telt zelf niet mee. */
export function dealsLeft(s, c) {
  const left = Object.fromEntries(Object.entries(DEALS).map(([k, deal]) => [k, deal.times]));
  s.rounds.forEach((r, i) => {
    if (i !== c.idx && DEALS[r.k]) left[r.k]--;
  });
  return left;
}

/** Wat er nog ontbreekt, of een lege tekst als de ronde klaar is. */
export function kingMissing(s, c) {
  const deal = DEALS[c.k];
  if (!deal) return 'Kies een spel';
  if (dealsLeft(s, c)[c.k] < 1) return 'Dit spel is al gespeeld';
  const waiting = s.players.filter(p => !isNum(c.n?.[p])).length;
  if (waiting) return `Nog ${plural(waiting, 'speler', 'spelers')}`;
  const total = sum(c.n);
  if (total < deal.count) return `Nog ${plural(deal.count - total, ...deal.unit)}`;
  return total > deal.count ? `${plural(total - deal.count, ...deal.unit)} te veel` : '';
}

/** Of de min- en de pluspunten van een heel spel elkaar opheffen. */
export function kingBalance(game) {
  let minus = 0, plus = 0;
  for (const [k, deal] of Object.entries(DEALS)) {
    const points = deal.times * deal.count * kingPoints(game, k);
    if (deal.plus) plus += points;
    else minus += points;
  }
  return `Minspellen samen −${minus}, troef samen +${plus}.${minus === plus ? ' Alles samen 0.' : ''}`;
}

export const king = {
  label: '4 spelers',
  seats: [4],
  alwaysPoints: true,
  score: kingScore,
  newRound: () => ({ n: {} }),
  isComplete: (s, c) => !kingMissing(s, c),
  isFinished: s => s.rounds.length >= KING_ROUNDS,
  roundTag: r => DEALS[r.k]?.short,
};
