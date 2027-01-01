/* Slagen voorspellen (Chinees poepen): zeg vooraf hoeveel slagen je haalt. */
import { sum } from '../lib/objects.js';

/** Aantal kaarten in het boek. */
export const DECK = { min: 3, max: 104, standard: 52 };

export const BID_DEFAULTS = {
  ok: 5, okPer: 1, bad: 5, badPer: 1, deal: 'updown', deck: DECK.standard, max: 0, target: 0,
};
export const CHINEES_POEPEN = {
  id: 'cp', name: 'Chinees poepen', type: 'bid', unit: 'punten', high: true, color: '#b3122d', ...BID_DEFAULTS,
};

export const bidScore = (g, bid, tricks) =>
  bid === tricks ? g.ok + g.okPer * tricks : -(g.bad + g.badPer * Math.abs(bid - tricks));

/* ---------- kaarten per ronde ---------- */
/** Er moet altijd 1 kaart overblijven als troef. */
export const cardLimit = (g, playerCount) => Math.floor(((g.deck || DECK.standard) - 1) / playerCount);
/** De hoogste ronde van dit spel. */
export const highestRound = (g, playerCount) => Math.max(1, Math.min(g.max || 99, cardLimit(g, playerCount)));
export const maxCards = s => highestRound(s.game, s.players.length);

/** Omhoog tot het maximum en dan terug naar 1; s.down = vanaf welke ronde er vroeger gedaald wordt. */
export const falling = s =>
  s.game.deal === 'updown' &&
  ((s.down != null && s.rounds.length >= s.down) || s.rounds.some(r => r.cards >= maxCards(s)));

function nextCards(s) {
  const previous = s.rounds.at(-1)?.cards;
  if (!previous || s.game.deal === 'one') return 1;
  return falling(s) ? Math.max(1, previous - 1) : Math.min(maxCards(s), previous + 1);
}

/** Mag de groep nu al beslissen om te dalen? */
export const canTurn = (s, c) =>
  s.game.deal === 'updown' && c.idx == null && s.down == null &&
  s.rounds.length > 0 && !falling(s) && c.cards < maxCards(s);

/** Is er in deze ronde nog niets gezegd, dan daalt ze meteen; anders pas de volgende. */
export function turnPlan(s, c) {
  const previous = s.rounds.at(-1).cards;
  const now = previous > 1 && c.phase === 'bid' && !Object.keys(c.bids).length;
  return { now, at: s.rounds.length + (now ? 0 : 1), cards: (now ? previous : c.cards) - 1 };
}

/* ---------- beurtvolgorde ---------- */
/** players in zitvolgorde → wie begint in ronde no eerst, dan de tafel rond, de deler laatst. De eerste speler deelt ronde 1, daarna telkens de volgende. */
export function turnOrder(players, no) {
  const first = no % players.length;
  return [...players.slice(first), ...players.slice(0, first)];
}

/* ---------- regels voor het zeggen ---------- */
export const allFilled = (s, values) => s.players.every(p => values[p] != null);

/** De gezegde slagen mogen samen nooit gelijk zijn aan het aantal kaarten; een ronde van vóór deze regel blijft wel te verbeteren. */
function mustNotMatch(s, c) {
  const original = c.idx != null && s.rounds[c.idx];
  return s.game.hook !== false && !(original && sum(original.bids) === original.cards);
}
export const bidsMatch = (s, c) => mustNotMatch(s, c) && allFilled(s, c.bids) && sum(c.bids) === c.cards;

/** Moet er nog één iemand zeggen, dan ligt vast welk aantal niet meer mag. */
export function bannedBid(s, c) {
  const waiting = s.players.filter(p => c.bids[p] == null), n = c.cards - sum(c.bids);
  return mustNotMatch(s, c) && waiting.length === 1 && n >= 0 ? { player: waiting[0], n } : null;
}

export const bid = {
  label: 'Slagen voorspellen',
  hint: 'Zeg vooraf hoeveel slagen je haalt.',
  custom: true,
  alwaysPoints: true,
  score: (s, r, p) => bidScore(s.game, r.bids[p], r.tricks[p]),
  newRound: s => ({ phase: 'bid', cards: nextCards(s), bids: {}, tricks: {} }),
  isComplete: (s, c) => allFilled(s, c.tricks) && sum(c.tricks) === c.cards && !bidsMatch(s, c),
  hasEnoughCards: (g, n) => cardLimit(g, n) >= 1,
  isFinished: s => s.rounds.length > 0 && falling(s) && s.rounds.at(-1).cards <= 1,
};
