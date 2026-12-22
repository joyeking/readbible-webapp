import assert from 'node:assert/strict';
import test from 'node:test';
import { tapHaptic } from '../src/lib/haptics.js';

test('supported devices receive one short native vibration', () => {
  const calls = [];
  assert.equal(tapHaptic({ navigator: { vibrate: duration => { calls.push(duration); return true; } } }), true);
  assert.deepEqual(calls, [8]);
});

test('unsupported, blocked, and reduced-motion devices fail quietly', () => {
  assert.equal(tapHaptic({ navigator: {} }), false);
  assert.equal(tapHaptic({ navigator: { vibrate: () => false } }), false);
  assert.equal(tapHaptic({ navigator: { vibrate: () => { throw new Error('blocked'); } } }), false);
  let called = false;
  assert.equal(tapHaptic({
    navigator: { vibrate: () => { called = true; return true; } },
    matchMedia: () => ({ matches: true }),
  }), false);
  assert.equal(called, false);
});
