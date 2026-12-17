import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changedStudioMotion } from '../preview/studio-motion';

const draft = {
  tpl: 'birthday',
  camera: 'none' as const,
  effects: [{ kind: 'confetti' as const }],
  ov: { headline: { anim: { in: 'fade' as const }, x: .5, text: 'A birthday' } },
};

test('only motion settings qualify for automatic preview during history changes', () => {
  assert.equal(changedStudioMotion(draft, { ...draft, tpl: 'wedding' }), false);
  const visualWithoutMotion = { ...draft, ov: { headline: { ...draft.ov.headline, x: .4, text: 'Another birthday' } } };
  assert.equal(changedStudioMotion(draft, visualWithoutMotion), false);
  assert.equal(changedStudioMotion(draft, { ...draft, ov: {} }), true);
  assert.equal(changedStudioMotion(draft, { ...draft, camera: 'orbit' }), true);
  assert.equal(changedStudioMotion(draft, { ...draft, effects: [] }), true);
  assert.equal(changedStudioMotion(draft, { ...draft, effects: [{ ...draft.effects[0], size: 1.5 }] }), true);
  assert.equal(changedStudioMotion(draft, { ...draft, effects: [{ ...draft.effects[0], plane: 'after', after: 'headline' }] }), true);
});
