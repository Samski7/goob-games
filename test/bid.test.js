import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bannedBid, bid, bidsMatch, CHINEES_POEPEN, maxCards, turnOrder, turnPlan } from '../src/games/bid.js';
import { session } from './helpers.js';

const game = { ...CHINEES_POEPEN, deck: 10 }; // 3 spelers: hoogstens 3 kaarten
const players = ['a', 'b', 'c'];
const withCards = (...cards) => session(game, players, cards.map(n => ({ cards: n })));

test('juist gezegd geeft 5 + 1 per slag, fout kost 5 + 1 per slag ernaast', () => {
  const round = { bids: { a: 2, b: 0, c: 3 }, tricks: { a: 2, b: 0, c: 1 } };
  assert.deepEqual(players.map(p => bid.score(session(game, players), round, p)), [7, 5, -7]);
});

test('kaarten gaan omhoog tot het maximum en terug naar 1', () => {
  assert.equal(maxCards(withCards()), 3);
  const played = [];
  while (!bid.isFinished(withCards(...played))) played.push(bid.newRound(withCards(...played)).cards);
  assert.deepEqual(played, [1, 2, 3, 2, 1]);
});

test('vroeger dalen: deze ronde als er nog niets gezegd is, anders de volgende', () => {
  const s = withCards(1, 2);
  assert.deepEqual(turnPlan(s, { phase: 'bid', cards: 3, bids: {} }), { now: true, at: 2, cards: 1 });
  assert.deepEqual(turnPlan(s, { phase: 'bid', cards: 3, bids: { a: 1 } }), { now: false, at: 3, cards: 2 });
});

test('de gezegde slagen mogen niet uitkomen', () => {
  const s = withCards();
  assert.equal(bidsMatch(s, { cards: 3, bids: { a: 1, b: 1, c: 1 } }), true);
  assert.equal(bidsMatch(s, { cards: 3, bids: { a: 1, b: 1, c: 2 } }), false);
  assert.deepEqual(bannedBid(s, { cards: 3, bids: { a: 1, b: 1 } }), { player: 'c', n: 1 });
  const allowed = session({ ...game, hook: false }, players);
  assert.equal(bidsMatch(allowed, { cards: 3, bids: { a: 1, b: 1, c: 1 } }), false);
});

test('de eerste speler deelt ronde 1 en staat laatst, en dat schuift elke ronde één plaats op', () => {
  assert.deepEqual([1, 2, 3, 4].map(no => turnOrder(players, no).join('')), ['bca', 'cab', 'abc', 'bca']);
  assert.deepEqual(players, ['a', 'b', 'c']);
});

test('een ronde is pas klaar als alle slagen verdeeld zijn', () => {
  const s = withCards(), bids = { a: 0, b: 0, c: 0 };
  assert.equal(bid.isComplete(s, { cards: 2, bids, tricks: { a: 2, b: 0 } }), false);
  assert.equal(bid.isComplete(s, { cards: 2, bids, tricks: { a: 1, b: 0, c: 0 } }), false);
  assert.equal(bid.isComplete(s, { cards: 2, bids, tricks: { a: 2, b: 0, c: 0 } }), true);
});
