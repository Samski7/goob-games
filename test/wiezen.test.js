import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wiez, WIEZEN, wiezMissing, wiezScores } from '../src/games/wiezen.js';
import { session } from './helpers.js';

const s = session(WIEZEN, ['a', 'b', 'c', 'd']);
const pair = { a: 1, b: 1 }, alone = { a: 1 };

test('vragen en meegaan: 2 punten + 1 per slag extra, alle 13 is dubbel', () => {
  assert.deepEqual(wiezScores(s, { c: 'vm', who: pair, t: 8 }), { a: 2, b: 2, c: -2, d: -2 });
  assert.deepEqual(wiezScores(s, { c: 'vm', who: pair, t: 10 }), { a: 4, b: 4, c: -4, d: -4 });
  assert.deepEqual(wiezScores(s, { c: 'vm', who: pair, t: 13 }), { a: 14, b: 14, c: -14, d: -14 });
  assert.deepEqual(wiezScores(s, { c: 'vm', who: pair, t: 6 }), { a: -4, b: -4, c: 4, d: 4 });
});

test('alleen spelen telt tegen elke tegenspeler', () => {
  assert.deepEqual(wiezScores(s, { c: 'ab', who: alone, t: 11 }), { a: 15, b: -5, c: -5, d: -5 });
  assert.deepEqual(wiezScores(s, { c: 'al', who: alone, t: 4 }), { a: -12, b: 4, c: 4, d: 4 });
});

test('miserie telt per speler apart', () => {
  const round = { c: 'mi', who: pair, ok: { a: true, b: false } };
  assert.deepEqual(wiezScores(s, round), { a: 28, b: -28, c: 0, d: 0 });
});

test('met 5 slaat er elke ronde iemand over', () => {
  const five = session(WIEZEN, ['a', 'b', 'c', 'd', 'e'], [{}]);
  assert.equal(wiez.newRound(five).out, 'b');
  assert.deepEqual(wiezScores(five, { c: 'vm', out: 'b', who: { a: 1, c: 1 }, t: 8 }), { a: 2, b: 0, c: 2, d: -2, e: -2 });
});

test('zegt wat er nog ontbreekt', () => {
  assert.equal(wiezMissing(s, {}), 'Kies wat er gespeeld wordt');
  assert.equal(wiezMissing(s, { c: 'vm', who: alone }), 'Kies 2 spelers');
  assert.equal(wiezMissing(s, { c: 'vm', who: pair }), 'Hoeveel slagen?');
  assert.equal(wiezMissing(s, { c: 'mi', who: alone, ok: {} }), 'Gelukt of mislukt?');
  assert.equal(wiezMissing(s, { c: 'vm', who: pair, t: 8 }), '');
});
