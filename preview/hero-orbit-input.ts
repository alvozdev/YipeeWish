const lastCard = 2;
export const clampOrbit = (phase: number) => Math.min(lastCard, Math.max(0, phase));

/** Leave a short undecided zone; a diagonal swipe belongs to native page scroll. */
export function orbitIntent(dx: number, dy: number): 'horizontal' | 'vertical' | undefined {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (Math.max(x, y) < 9) return;
  return x > y * 1.25 ? 'horizontal' : 'vertical';
}

export function orbitDragPhase(from: number, dx: number, width: number) {
  return clampOrbit(from - dx / Math.max(86, width * .32));
}

export function orbitWheelDelta(dx: number, dy: number, mode: number, height: number) {
  const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
  return delta * (mode === 1 ? 18 : mode === 2 ? height : 1);
}

export function orbitWheelPhase(from: number, delta: number) {
  return clampOrbit(from + Math.max(-1, Math.min(1, delta / 130)));
}
