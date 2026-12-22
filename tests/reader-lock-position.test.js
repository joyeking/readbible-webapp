import assert from 'node:assert/strict';
import test from 'node:test';
import { getLockPosition } from '../src/lib/readerLockPosition.js';

const area = { left: 12, top: 60, width: 360, height: 540 };
const button = { width: 120, height: 40 };

test('lock position accounts for the entire button when dragged to the edges', () => {
  assert.deepEqual(getLockPosition(area, button, -20, 20), { x: 0, y: 0 });
  assert.deepEqual(getLockPosition(area, button, 500, 800), { x: 100, y: 100 });
  assert.deepEqual(getLockPosition(area, button, 132, 310), { x: 50, y: 50 });
});

test('lock position stays valid when there is no room to move', () => {
  assert.deepEqual(getLockPosition({ ...area, width: 100, height: 40 }, button, 100, 100), { x: 0, y: 0 });
});
