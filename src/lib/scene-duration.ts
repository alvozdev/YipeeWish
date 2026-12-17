/** The Studio defaults to eight seconds; published v1 cards may run up to 30. */
export const DEFAULT_SCENE_SECONDS = 8;
export const MAX_SCENE_SECONDS = 30;
export const STUDIO_SCENE_SECONDS = [8, 12, 16, 20, 30] as const;
export type StudioSeconds = typeof STUDIO_SCENE_SECONDS[number];

export function studioSeconds(value: unknown): StudioSeconds {
  return STUDIO_SCENE_SECONDS.find((option) => option === value) ?? DEFAULT_SCENE_SECONDS;
}

/** Keep old/externally shared durations, including valid fractional seconds. */
export function sceneSeconds(value?: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= MAX_SCENE_SECONDS
    ? value : DEFAULT_SCENE_SECONDS;
}

/** Fit whole ambient passes to the timeline, keeping the original cadence. */
export function ambientCycleSeconds(duration?: number): number {
  const full = sceneSeconds(duration);
  return full / Math.max(1, Math.round(full / DEFAULT_SCENE_SECONDS));
}

/** GIF stores whole hundredths. Quantize elapsed time, not individual frames. */
export function gifFrameDelayMs(frame: number, fps: number, duration: number): number {
  const boundary = (i: number) => Math.round(Math.min(duration, i / fps) * 100);
  return (boundary(frame + 1) - boundary(frame)) * 10;
}

/** Scale the long clip's pixel and frame budget without shortening playback. */
export function mp4Profile(duration: number): { longEdge: number; fps: number } {
  return duration >= 20 ? { longEdge: 1080, fps: 24 } : { longEdge: 1280, fps: 30 };
}
