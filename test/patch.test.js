import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyOps, diff } from '../src/data/patch.js';

test('diff en applyOps heffen elkaar op', () => {
  const before = { name: 'x', gone: 1, live: { r0: { bids: { a: 1 } } }, rounds: [{ n: 1 }] };
  const after = { name: 'y', live: { r0: { bids: { a: 1, b: 2 } }, r1: {} }, rounds: [{ n: 1 }, { n: 2 }] };
  assert.deepEqual(applyOps(before, diff(before, after)), after);
});

test('twee toestellen overschrijven elkaars invoer niet', () => {
  const base = { live: { r0: { bids: {} } }, rounds: [] };
  const mine = { live: { r0: { bids: { a: 1 } } }, rounds: [] };
  const theirs = { live: { r0: { bids: { b: 2 } } }, rounds: [] };
  assert.deepEqual(applyOps(theirs, diff(base, mine)).live.r0.bids, { a: 1, b: 2 });
});

test('een nieuwe ronde wordt apart verstuurd', () => {
  assert.deepEqual(diff({ rounds: [{ n: 1 }] }, { rounds: [{ n: 1 }, { n: 2 }] }), [{ p: ['rounds', '1'], v: { n: 2 } }]);
});

test('i:1 laat een bestaande waarde staan', () => {
  assert.deepEqual(applyOps({ a: { b: 1 } }, [{ p: ['a'], v: {}, i: 1 }]), { a: { b: 1 } });
});
