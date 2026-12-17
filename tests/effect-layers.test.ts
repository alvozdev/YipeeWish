import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { renderScene, type RenderOptions } from '../src/engine/render';
import type { Scene, EffectLayer } from '../src/engine/types';
import { validCard } from '../worker/share';
import { defaultDelivery } from '../preview/reveal';

(globalThis as unknown as { __ywCanvas: typeof createCanvas }).__ywCanvas = createCanvas;
(globalThis as unknown as { Path2D: typeof Path2D }).Path2D = Path2D;

const fill = { type: 'solid', color: '#422f2c' } as const;
const scene: Scene = {
  v: 1, w: 400, h: 560, bg: { type: 'solid', color: '#12151f' },
  elements: [
    { type: 'shape', id: 'left', shape: 'rect', x: 100, y: 280, w: 200, h: 560, fill },
    { type: 'shape', id: 'right', shape: 'rect', x: 300, y: 280, w: 200, h: 560, fill },
  ],
};
const fx: EffectLayer = { kind: 'snow', amount: 2.5, size: 2.5, color: '#f8d377' };
function pixels(effects: EffectLayer[], options: RenderOptions = { t: 2.5 }) {
  const ctx = createCanvas(scene.w, scene.h).getContext('2d');
  renderScene(ctx as unknown as CanvasRenderingContext2D, { ...scene, effects }, options);
  const rows = ctx.getImageData(0, 0, scene.w, scene.h).data;
  const half = (offset: number) => Buffer.concat(Array.from({ length: scene.h }, (_, y) =>
    Buffer.from(rows.slice(y * scene.w * 4 + offset, y * scene.w * 4 + offset + scene.w * 2))));
  return [half(0), half(scene.w * 2)];
}
test('effects can composite under, over, and after a real element', () => {
  const still = pixels([]);
  const legacy = pixels([fx]);
  assert.deepEqual(legacy, pixels([{ ...fx, plane: 'front' }]));
  assert.deepEqual(still, pixels([{ ...fx, plane: 'behind' }]));
  const middle = pixels([{ ...fx, plane: 'after', after: 'left' }]);
  assert.deepEqual(middle[0], legacy[0]);
  assert.deepEqual(middle[1], still[1]);
  assert.notDeepEqual(middle[0], still[0]);
  assert.notDeepEqual(legacy[1], still[1]);
  assert.deepEqual(legacy, pixels([{ ...fx, plane: 'after', after: 'deleted' }]));
});
test('PNG/PDF still mode draws opted-in effects in the same plane only', () => {
  const opts = { t: Infinity, stillLayeredEffects: true };
  const still = pixels([], opts);
  assert.deepEqual(still, pixels([fx], opts));
  assert.deepEqual(still, pixels([{ ...fx, plane: 'behind' }], opts));
  const middle = pixels([{ ...fx, plane: 'after', after: 'left' }], opts);
  assert.notDeepEqual(middle[0], still[0]);
  assert.deepEqual(middle[1], still[1]);
  assert.deepEqual(still, pixels([{ ...fx, plane: 'front' }], { ...opts, noEffect: true }));
});
test('shared v1 scenes accept legacy or supported effect layers and reject invalid placement', () => {
  const card = (layer: object) => ({
    version: 1, occasion: 'birthday', palette: 'sunset', from: '',
    delivery: defaultDelivery('birthday'), scene: { ...scene, effects: [{ ...fx, ...layer }] },
  });
  for (const layer of [{}, { plane: 'front' }, { plane: 'behind' }, { plane: 'after', after: 'left' }, { plane: 'after', after: 'removed' }])
    assert.ok(validCard(card(layer)), JSON.stringify(layer));
  for (const layer of [{ plane: 'middle' }, { plane: 1 }, { plane: NaN }, { plane: Infinity }, { plane: null }, { plane: 'after' }, { plane: 'after', after: 5 }, { plane: 'after', after: 'bad anchor' }, { plane: 'behind', after: 'left' }])
    assert.equal(validCard(card(layer)), false, JSON.stringify(layer));
});
