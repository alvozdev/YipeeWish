import test from 'node:test';
import assert from 'node:assert/strict';
import { clampUnit, orbitPose } from '../preview/home-orbit';

test('all cards individually come to the front, with visible flank separation', () => {
  for (const count of [3, 8]) for (let i = 0; i < count; i++) {
    const front = orbitPose(i, count, i, 320);
    assert.equal(front.x, 0);
    assert.equal(front.opacity, 1);
    assert.equal(front.scale, 1);
    const left = orbitPose((i + count - 1) % count, count, i, 320);
    const right = orbitPose((i + 1) % count, count, i, 320);
    assert.ok(left.x < -88 && right.x > 88);
    assert.ok(left.layer < front.layer && right.layer < front.layer);
    assert.ok(left.opacity > .9 && right.opacity > .9);
  }
});

test('the invisible orbit seam never visibly jumps and progress clamps to the track', () => {
  for (const count of [8]) {
    assert.ok(orbitPose(0, count, count / 2 - .001, 320).opacity < .01);
    assert.equal(orbitPose(0, count, count / 2, 320).opacity, 0);
  }
  assert.equal(clampUnit(-1), 0);
  assert.equal(clampUnit(2), 1);
});

test('the third hero card rises into view at the point of greatest overlap', () => {
  const rear = orbitPose(2, 3, .5, 320, 290);
  assert.equal(rear.opacity, 1);
  assert.ok(Math.abs(rear.x) < .001);
  assert.ok(rear.y < -80);
  assert.ok(rear.layer < orbitPose(0, 3, .5, 320, 290).layer);
});
