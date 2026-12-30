import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { canon, findByName, people } from '../src/data/players.js';
import { stats } from '../src/data/stats.js';
import { data, put } from '../src/data/store.js';

const color = '#0b4f8a';

beforeEach(() => {
  for (const collection of Object.values(data)) for (const id in collection) delete collection[id];
  put('players', 'p1', { name: 'Daan', color });
  put('players', 'p2', { name: 'Sam', color });
  put('players', 'p3', { name: ' daan ', color });
});

test('dezelfde naam is dezelfde persoon, met het oudste nummer', () => {
  assert.equal(canon('p3'), 'p1');
  assert.equal(findByName('DAAN'), 'p1');
  put('players', 'p3', { ...data.players.p3, name: 'Bert' });
  assert.equal(canon('p3'), 'p3');
});

test('gespeeld, gewonnen en onderling tellen per persoon', () => {
  const game = { name: 'Pesten', type: 'points', high: false };
  const round = (a, b) => [{ pts: a }, { pts: b }];
  put('sessions', 's1', { game, names: {}, live: {}, start: 1, done: true, players: ['p1', 'p2'], rounds: round({ p1: 1, p2: 5 }, { p1: 2, p2: 0 }) });
  put('sessions', 's2', { game, names: {}, live: {}, start: 2, done: true, players: ['p3', 'p2'], rounds: round({ p3: 9, p2: 1 }, {}) });
  assert.deepEqual(people().map(x => [x.id, x.played, x.won]), [['p1', 2, 1], ['p2', 2, 1]]);
  const { p1 } = stats(Object.values(data.sessions));
  assert.deepEqual(p1.games.Pesten, { played: 2, won: 1, total: 12, low: 3, high: 9 });
  assert.deepEqual([p1.beat, p1.lostTo], [{ p2: 1 }, { p2: 1 }]);
});
