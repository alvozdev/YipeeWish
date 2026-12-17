export const clampUnit = (n: number) => Math.max(0, Math.min(1, n));

/** An evenly spaced track with a front slot for every card, including the last. */
export function orbitPose(index: number, count: number, position: number, width: number, height = width) {
  if (count === 3) {
    // The far card rises over the two foreground cards at the half-turn.
    // This leaves a visible edge even when they overlap horizontally.
    const angle = (index - position) * 2 * Math.PI / count;
    const side = Math.sin(angle);
    const depth = (Math.cos(angle) + 1) / 2;
    return {
      x: side * width * .33,
      y: -Math.pow(1 - depth, 2.6) * height * .29,
      z: (depth - 1) * 110,
      turn: -side * 24,
      tilt: side * 8,
      scale: .70 + depth * .30,
      opacity: 1,
      layer: Math.round(depth * 1000),
    };
  }
  const half = count / 2;
  const slot = ((index - position + half + count) % count) - half;
  const distance = Math.abs(slot);
  const angle = Math.min(distance, 2) * Math.PI / 4;
  const depth = Math.cos(angle);
  const side = Math.sign(slot);
  const offset = side * Math.sin(angle);
  return {
    x: offset * width * .47,
    y: (1 - depth) * Math.min(47, width * .13),
    z: (depth - 1) * 140,
    turn: -offset * 32,
    tilt: offset * 11,
    scale: .63 + depth * .37,
    // At the cyclic seam, fade the card out before it moves to the other side.
    opacity: clampUnit((Math.min(half, 2.38) - distance) / .75),
    layer: Math.round(1_000 - distance * 100),
  };
}
