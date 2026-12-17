import type { AnimSpec, CameraMove, EffectLayer } from '../src/engine/types';

type MotionState = {
  tpl: string;
  camera: CameraMove;
  effects: EffectLayer[];
  ov: Record<string, { anim?: AnimSpec }>;
};

const anim = (a?: AnimSpec) => [a?.in, a?.loop, a?.delay, a?.dur];
const effect = (e: EffectLayer) => [e.kind, e.amount, e.size, e.speed, e.color, e.plane, e.after];

/** Undo of text, sticker position etc. must not unexpectedly start playback. */
export function changedStudioMotion(before: MotionState, after: MotionState): boolean {
  if (before.tpl !== after.tpl) return false;
  if (before.camera !== after.camera || JSON.stringify(before.effects.map(effect)) !== JSON.stringify(after.effects.map(effect))) return true;
  for (const id of new Set([...Object.keys(before.ov), ...Object.keys(after.ov)])) {
    if (anim(before.ov[id]?.anim).some((value, i) => value !== anim(after.ov[id]?.anim)[i])) return true;
  }
  return false;
}
