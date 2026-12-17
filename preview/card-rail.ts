/** Native scroll owns drag and momentum. The script only handles buttons and
 * updates the position indicator after scrolling settles. */
export function bindCardRail(rail: HTMLUListElement) {
  const slides = Array.from(rail.children) as HTMLLIElement[];
  if (slides.length === 0) return;
  const links = slides.map((slide) => slide.querySelector('a')!);
  const region = rail.parentElement!;
  const prev = region.querySelector<HTMLButtonElement>('#hero-rail-prev')!;
  const next = region.querySelector<HTMLButtonElement>('#hero-rail-next')!;
  const count = region.querySelector<HTMLElement>('#hero-rail-count')!;
  const status = region.querySelector<HTMLElement>('#hero-rail-status')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let pending: number | null = null;
  let settleTimer = 0;

  const center = (slide: HTMLElement) => slide.offsetLeft + slide.offsetWidth / 2;
  const targetLeft = (index: number) => center(slides[index]) - rail.clientWidth / 2;
  const clamp = (index: number) => Math.max(0, Math.min(slides.length - 1, index));

  function nearest() {
    const midpoint = rail.scrollLeft + rail.clientWidth / 2;
    let nearestIndex = 0;
    let distance = Infinity;
    for (let index = 0; index < slides.length; index++) {
      const d = Math.abs(center(slides[index]) - midpoint);
      if (d < distance) { distance = d; nearestIndex = index; }
    }
    return nearestIndex;
  }
  function update(index: number, announce = false) {
    links[active].removeAttribute('aria-current');
    active = index;
    links[active].setAttribute('aria-current', 'true');
    const position = `${active + 1} of ${slides.length}`;
    count.textContent = `${active + 1} / ${slides.length}`;
    count.setAttribute('aria-label', 'Design ' + position);
    prev.setAttribute('aria-disabled', String(active === 0));
    next.setAttribute('aria-disabled', String(active === slides.length - 1));
    if (announce) status.textContent = `${links[active].textContent?.trim()}. Design ${position}.`;
  }
  function settle() {
    clearTimeout(settleTimer);
    const index = nearest();
    update(index, pending === index);
    pending = null;
  }
  function cueSettle() {
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 170);
  }
  function go(index: number, focus = false) {
    const goal = clamp(index);
    if (goal === (pending ?? nearest())) return;
    pending = goal;
    if (focus) links[goal].focus({ preventScroll: true });
    rail.scrollTo({ left: targetLeft(goal), behavior: motion.matches ? 'instant' : 'smooth' });
    cueSettle();
  }
  prev.addEventListener('click', () => go((pending ?? nearest()) - 1));
  next.addEventListener('click', () => go((pending ?? nearest()) + 1));
  rail.addEventListener('scroll', cueSettle, { passive: true });
  rail.addEventListener('scrollend', settle);
  rail.addEventListener('pointerdown', () => { pending = null; }, { passive: true });
  rail.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const from = links.indexOf(event.target as HTMLAnchorElement);
    if (from < 0) return;
    const target = event.key === 'ArrowLeft' ? from - 1 : event.key === 'ArrowRight' ? from + 1
      : event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1 : null;
    if (target === null) return;
    event.preventDefault();
    go(target, true);
  });
  new ResizeObserver(cueSettle).observe(rail);
  update(nearest());
  region.querySelector<HTMLElement>('.hero-rail-controls')!.hidden = false;
}
