import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { session } from './helpers.js';

const saved = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: k => saved.get(k) ?? null,
    setItem: (k, v) => saved.set(k, v),
    removeItem: k => saved.delete(k),
  },
});
const { data } = await import('../src/data/store.js');
const { people } = await import('../src/data/players.js');
const { forgetFinished, leaveTemporary, putTemporary, removeTemporary, temporary } = await import('../src/data/temporary.js');

const game = { name: 'Pesten', type: 'points', high: true };
const player = name => ({ name, color: '#0b4f8a' });

beforeEach(() => {
  for (const c in temporary) for (const id in temporary[c]) delete temporary[c][id];
  saved.clear();
  putTemporary('players', 'a', player('An'));
  putTemporary('players', 'b', player('Bo'));
});

test('namen komen pas op het toestel als het spel begint', () => {
  assert.equal(saved.size, 0);
  putTemporary('sessions', 's', session(game, ['a', 'b']));
  assert.match([...saved.values()].join(), /"An"/);
});

test('na het afronden blijft er niets op het toestel, en na het verlaten ook niets in de app', () => {
  putTemporary('games', 'cp', { deck: 36 });
  putTemporary('sessions', 's', session(game, ['a', 'b']));
  putTemporary('sessions', 's', { ...temporary.sessions.s, done: true });
  assert.equal(saved.size, 0);
  forgetFinished('s');
  assert.ok(temporary.sessions.s, 'de uitslag staat nog op het scherm');
  forgetFinished();
  assert.deepEqual(temporary, { players: {}, games: {}, sessions: {} });
});

test('een ander lopend spel blijft staan, met enkel zijn eigen spelers', () => {
  putTemporary('players', 'c', player('Ce'));
  putTemporary('sessions', 's', { ...session(game, ['a', 'b']), done: true });
  putTemporary('sessions', 't', session(game, ['b', 'c']));
  forgetFinished();
  assert.deepEqual(Object.keys(temporary.players), ['b', 'c']);
  assert.doesNotMatch([...saved.values()].join(), /"An"/);
});

test('weggooien of vertrekken zonder te beginnen wist ook de namen', () => {
  putTemporary('sessions', 's', session(game, ['a', 'b']));
  removeTemporary('sessions', 's');
  assert.deepEqual(temporary.players, {});
  putTemporary('players', 'a', player('An'));
  leaveTemporary();
  assert.deepEqual(temporary.players, {});
  assert.equal(saved.size, 0);
});

test('niets komt bij de gedeelde gegevens', () => {
  putTemporary('sessions', 's', { ...session(game, ['a', 'b']), done: true });
  assert.deepEqual(data, { players: {}, games: {}, sessions: {} });
  assert.deepEqual(people(), []);
});
