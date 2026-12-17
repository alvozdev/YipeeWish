export type OpeningGesture = 'tap' | 'pull' | 'hold' | 'swipe' | 'rotate' | 'scratch';
export const HOLD_MS = 650;
export const gestureName: Record<OpeningGesture, string> = {
  tap: 'Tap', pull: 'Pull up', hold: 'Hold', swipe: 'Swipe left', rotate: 'Turn clockwise', scratch: 'Scratch',
};
const paths: Record<OpeningGesture, string> = {
  tap: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  pull: '<path d="M12 20V4m-5 5 5-5 5 5"/>',
  swipe: '<path d="M20 12H4m5-5-5 5 5 5"/>',
  rotate: '<path d="M20 11a8 8 0 1 0-3 7m3-7V5m0 6h-6"/>',
  hold: '<circle cx="12" cy="12" r="8" stroke-dasharray="2 3"/><circle cx="12" cy="12" r="3"/>',
  scratch: '<path d="m4 16 4-8 3 8 4-8 3 8 2-4"/>',
};
export function gestureIcon(gesture: OpeningGesture) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[gesture]}</svg>`;
}
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const wrap = (r: number) => Math.atan2(Math.sin(r), Math.cos(r));
export function gestureProgress(gesture: OpeningGesture, dx: number, dy: number, elapsed: number, angle: number) {
  switch (gesture) {
    case 'pull': return clamp(-dy / 58);
    case 'swipe': return clamp(-dx / 58);
    case 'hold': return Math.hypot(dx, dy) > 18 ? 0 : clamp(elapsed / HOLD_MS);
    case 'rotate': return clamp(angle / (Math.PI * .28));
    default: return 0;
  }
}

/** Reset when the selected reveal changes; pointer capture allows release outside the object. */
export function bindOpeningGesture(
  target: HTMLButtonElement,
  gesture: OpeningGesture,
  seek: (progress: number) => void,
  open: () => void,
) {
  if (gesture === 'tap' || gesture === 'scratch') return () => {};
  const ctrl = new AbortController(), opts = { signal: ctrl.signal };
  let raf = 0;
  let pointer: { id: number; x: number; y: number; cx: number; cy: number; t: number; lastAngle: number; turn: number; dx: number; dy: number; cancelled: boolean } | null = null;
  const reset = () => {
    const p = pointer;
    pointer = null;
    cancelAnimationFrame(raf);
    if (p && target.hasPointerCapture(p.id)) target.releasePointerCapture(p.id);
    seek(0);
  };
  const progress = () => pointer && !pointer.cancelled ? gestureProgress(gesture, pointer.dx, pointer.dy, performance.now() - pointer.t, pointer.turn) : 0;
  const update = (ev: PointerEvent) => {
    if (!pointer || ev.pointerId !== pointer.id) return;
    const p = pointer;
    p.dx = ev.clientX - p.x;
    p.dy = ev.clientY - p.y;
    if (gesture === 'hold' && Math.hypot(p.dx, p.dy) > 18) p.cancelled = true;
    if (gesture === 'rotate' && Math.hypot(ev.clientX - p.cx, ev.clientY - p.cy) >= 14) {
      const angle = Math.atan2(ev.clientY - p.cy, ev.clientX - p.cx);
      p.turn = Math.max(0, p.turn + wrap(angle - p.lastAngle));
      p.lastAngle = angle;
    }
  };
  target.addEventListener('pointerdown', (ev) => {
    if (pointer || !ev.isPrimary || ev.button !== 0 || target.disabled) return;
    const r = target.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    pointer = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, cx, cy, t: performance.now(), lastAngle: Math.atan2(ev.clientY - cy, ev.clientX - cx), turn: 0, dx: 0, dy: 0, cancelled: false };
    target.setPointerCapture(ev.pointerId);
    const follow = () => {
      if (!pointer) return;
      const p = progress();
      seek(p);
      if (p < 1 && !pointer.cancelled) raf = requestAnimationFrame(follow);
    };
    if (gesture === 'hold') follow();
  }, opts);
  target.addEventListener('pointermove', (ev) => { update(ev); seek(progress()); }, opts);
  target.addEventListener('pointerup', (ev) => {
    if (pointer?.id !== ev.pointerId) return;
    update(ev);
    const done = progress() >= 1;
    if (done) {
      pointer = null;
      cancelAnimationFrame(raf);
      seek(1);
      open();
    } else reset();
  }, opts);
  target.addEventListener('pointercancel', reset, opts);
  target.addEventListener('lostpointercapture', () => { if (pointer) reset(); }, opts);
  // Enter, Space and an assistive technology's click always work at the object.
  target.addEventListener('click', (ev) => {
    if (ev.detail) { ev.stopImmediatePropagation(); return; }
    open();
  }, opts);
  return () => { ctrl.abort(); reset(); };
}
