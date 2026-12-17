import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ambientCycleSeconds, gifFrameDelayMs, mp4Profile, sceneSeconds, studioSeconds, STUDIO_SCENE_SECONDS } from '../src/lib/scene-duration';
import { cameraAt } from '../src/engine/render';
import type { Scene } from '../src/engine/types';

test('missing or malformed drafts restore 8, and each supported choice persists', () => {
  for (const value of [undefined, '', '30', null, -1, 10, 31, NaN]) assert.equal(studioSeconds(value), 8);
  for (const value of STUDIO_SCENE_SECONDS) assert.equal(studioSeconds(value), value);
  assert.equal(sceneSeconds(12.5), 12.5);
  assert.equal(sceneSeconds(31), 8);
});

test('15 fps GIF rounds the cumulative clock so all presets export their exact lengths', () => {
  for (const seconds of [...STUDIO_SCENE_SECONDS, 12.35]) {
    const fps = 15, n = Math.ceil(fps * seconds);
    const delays = Array.from({ length: n }, (_, i) => gifFrameDelayMs(i, fps, seconds));
    assert.equal(delays.reduce((a, v) => a + v, 0), seconds * 1000);
    assert.ok(delays.every((v) => v >= 0 && v <= 70 && v % 10 === 0));
  }
});

test('30-second ambient loops maintain cadence and seamless camera endpoints', () => {
  assert.equal(ambientCycleSeconds(8), 8);
  assert.equal(ambientCycleSeconds(30), 7.5);
  for (const duration of STUDIO_SCENE_SECONDS) {
    const period = ambientCycleSeconds(duration);
    assert.ok(Math.abs(duration / period - Math.round(duration / period)) < 1e-9);
    assert.ok(period >= 6 && period <= 8);
    const scene = { camera: 'orbit', duration, w: 1000, h: 1400 } as Scene;
    const first = cameraAt(scene, 0), finish = cameraAt(scene, duration);
    assert.ok(Math.abs(first.x - finish.x) < 1e-9);
    assert.ok(Math.abs(first.y - finish.y) < 1e-9);
    assert.notEqual(cameraAt(scene, period / 4).x, first.x);
  }
});

test('MP4 retains the short profile and lowers the long-clip render budget, not duration', () => {
  assert.deepEqual(mp4Profile(8), { longEdge: 1280, fps: 30 });
  assert.deepEqual(mp4Profile(16), { longEdge: 1280, fps: 30 });
  for (const seconds of [20, 30]) {
    const { longEdge, fps } = mp4Profile(seconds);
    assert.deepEqual({ longEdge, fps }, { longEdge: 1080, fps: 24 });
    assert.equal(Math.round(fps * seconds) / fps, seconds);
  }
});
