import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gestureProgress as progress, HOLD_MS } from '../preview/opening-gesture';

test('real opening gestures require the advertised direction and threshold', () => {
  assert.equal(progress('pull', 0, -58, 0, 0), 1);
  assert.equal(progress('pull', 0, 70, 0, 0), 0);
  assert.equal(progress('swipe', -58, 0, 0, 0), 1);
  assert.equal(progress('swipe', 70, 0, 0, 0), 0);
  assert.equal(progress('rotate', 0, 0, 0, Math.PI / 2), 1);
  assert.equal(progress('rotate', 0, 0, 0, -Math.PI / 2), 0);
  assert.equal(progress('hold', 0, 0, HOLD_MS, 0), 1);
  assert.equal(progress('hold', 18, 18, HOLD_MS * 2, 0), 0);
  assert.ok(progress('hold', 0, 0, HOLD_MS / 2, 0) < 1);
});
