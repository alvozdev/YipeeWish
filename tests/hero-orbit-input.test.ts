import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orbitIntent, orbitDragPhase, orbitWheelDelta, orbitWheelPhase, settleOrbitWheel } from '../preview/hero-orbit-input';

test('a tap or tiny jitter is undecided; a vertical or diagonal pan stays native', () => {
  assert.equal(orbitIntent(5, -8), undefined);
  assert.equal(orbitIntent(-20, 6), 'horizontal');
  assert.equal(orbitIntent(6, -20), 'vertical');
  assert.equal(orbitIntent(26, -24), 'vertical');
});
test('horizontal dragging advances or reverses without wrapping at either edge', () => {
  assert.equal(Math.round(orbitDragPhase(0, -92, 320)), 1);
  assert.equal(Math.round(orbitDragPhase(1, 92, 390)), 0);
  assert.equal(orbitDragPhase(0, 1000, 320), 0);
  assert.equal(orbitDragPhase(2, -1000, 320), 2);
});
test('wheel deltas use the dominant axis and release both bounds', () => {
  assert.equal(orbitWheelDelta(30, 10, 0, 500), 30);
  assert.equal(orbitWheelDelta(0, -3, 1, 500), -54);
  assert.equal(orbitWheelDelta(1, 2, 2, 500), 1000);
  assert.equal(orbitWheelPhase(0, -26), 0);
  assert.equal(orbitWheelPhase(2, 26), 2);
  assert.equal(orbitWheelPhase(1, 130), 2);
  assert.equal(orbitWheelPhase(1, -130), 0);
});

test('one traditional wheel notch selects either adjacent card without making jitter jump', () => {
  const notch = orbitWheelDelta(0, 3, 1, 500);
  assert.equal(settleOrbitWheel(0, orbitWheelPhase(0, notch)), 1);
  assert.equal(settleOrbitWheel(1, orbitWheelPhase(1, notch)), 2);
  assert.equal(settleOrbitWheel(1, orbitWheelPhase(1, -notch)), 0);
  assert.equal(settleOrbitWheel(1, orbitWheelPhase(1, -7)), 1);
  assert.equal(settleOrbitWheel(2, orbitWheelPhase(2, notch)), 2);
  assert.equal(settleOrbitWheel(0, orbitWheelPhase(0, -notch)), 0);
});
