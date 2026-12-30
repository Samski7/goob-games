import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dealsLeft, king, KING_ROUNDS, kingBalance, KINGEN, kingMissing } from '../src/games/kingen.js';
import { session } from './helpers.js';

const players = ['a', 'b', 'c', 'd'];

test('minspellen kosten punten, troef levert ze op', () => {
  const s = session(KINGEN, players);
  assert.equal(king.score(s, { k: 'hk', n: { a: 1 } }, 'a'), -40);
  assert.equal(king.score(s, { k: 'tf', n: { a: 5 } }, 'a'), 25);
});

test('10 rondes: elk minspel 1 keer, troef 4 keer', () => {
  assert.equal(KING_ROUNDS, 10);
  const s = session(KINGEN, players, [{ k: 'hk' }, { k: 'tf' }]);
  assert.equal(dealsLeft(s, {}).tf, 3);
  assert.equal(dealsLeft(s, {}).hk, 0);
  assert.equal(dealsLeft(s, { idx: 0 }).hk, 1);
});

test('zegt wat er nog ontbreekt', () => {
  const s = session(KINGEN, players, [{ k: 'hk' }]);
  assert.equal(kingMissing(s, { k: 'hk' }), 'Dit spel is al gespeeld');
  assert.equal(kingMissing(s, { k: 'da', n: { a: 1 } }), 'Nog 3 spelers');
  assert.equal(kingMissing(s, { k: 'da', n: { a: 1, b: 1, c: 1, d: 0 } }), 'Nog 1 dame');
  assert.equal(kingMissing(s, { k: 'da', n: { a: 2, b: 2, c: 2, d: 0 } }), '2 dames te veel');
  assert.equal(kingMissing(s, { k: 'da', n: { a: 2, b: 2, c: 0, d: 0 } }), '');
});

test('de standaardpunten heffen elkaar op', () => {
  assert.equal(kingBalance(KINGEN), 'Minspellen samen −260, troef samen +260. Alles samen 0.');
});
