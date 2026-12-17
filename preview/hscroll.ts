// Mouse support for every horizontal strip (fonts, effects, stickers,
// templates, colors, tabs): the vertical wheel scrolls it sideways, and a
// left-button drag pans it. Touch keeps its native swipe. A drag never fires
// a click on the chip under the pointer. No scrollbar is shown.

const SKIP = 'input, textarea, select, [contenteditable], .kr';
const DRAG_PX = 6;

function scroller(from: EventTarget | null): HTMLElement | null {
  let el = from instanceof Element ? (from as HTMLElement) : null;
  if (el?.closest("[data-native-scroll]")) return null;
  while (el && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const ox = getComputedStyle(el).overflowX;
      if (ox === 'auto' || ox === 'scroll') return el;
    }
    el = el.parentElement;
  }
  return null;
}

function canScrollY(el: HTMLElement | null): boolean {
  while (el && el !== document.body) {
    if (el.scrollHeight > el.clientHeight + 1) {
      const oy = getComputedStyle(el).overflowY;
      if (oy === 'auto' || oy === 'scroll') return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function installHorizontalScroll(): void {
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || (e.target as Element | null)?.closest?.(SKIP)) return;
      const el = scroller(e.target);
      if (!el) return;
      // Trackpads already send sideways deltas; only map a mostly vertical wheel.
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * el.clientWidth : e.deltaY;
      const max = el.scrollWidth - el.clientWidth;
      const atEdge = (dy < 0 && el.scrollLeft <= 0) || (dy > 0 && el.scrollLeft >= max - 1);
      // At the end of a strip, let the wheel scroll the page as usual.
      if (atEdge && canScrollY(el.parentElement)) return;
      if (atEdge) return;
      e.preventDefault();
      el.scrollLeft += dy;
    },
    { passive: false },
  );

  let drag: { el: HTMLElement; id: number; x: number; left: number; moved: boolean; snap: string } | null = null;
  let swallowClick = false;

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if ((e.target as Element | null)?.closest?.(SKIP)) return;
    const el = scroller(e.target);
    if (!el) return;
    drag = { el, id: e.pointerId, x: e.clientX, left: el.scrollLeft, moved: false, snap: el.style.scrollSnapType };
  });

  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_PX) return;
      drag.moved = true;
      drag.el.style.scrollSnapType = 'none';
      drag.el.style.cursor = 'grabbing';
      drag.el.style.userSelect = 'none';
      try { drag.el.setPointerCapture(e.pointerId); } catch { /* element may be gone */ }
    }
    e.preventDefault();
    drag.el.scrollLeft = drag.left - dx;
  });

  const end = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.moved) return;
    swallowClick = true;
    setTimeout(() => (swallowClick = false), 0);
    d.el.style.cursor = '';
    d.el.style.userSelect = '';
    try { d.el.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    // Restore snapping after the pan settles so the strip doesn't jump mid-drag.
    requestAnimationFrame(() => (d.el.style.scrollSnapType = d.snap));
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  window.addEventListener(
    'click',
    (e) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  // Images and links inside strips would start a native drag otherwise.
  window.addEventListener('dragstart', (e) => {
    if (scroller(e.target)) e.preventDefault();
  });
}
