import { ensureFonts } from '../engine/fonts';
import { loadAssets, renderScene, sceneAssetUrls, type AssetMap } from '../engine/render';
import type { Scene } from '../engine/types';

type Reel = {
  canvas: HTMLCanvasElement;
  shell: HTMLElement;
  section: HTMLElement;
  scene?: Scene;
  ctx?: CanvasRenderingContext2D;
  scale: number;
  start: number;
  visible: boolean;
  loading?: Promise<void>;
  failed?: boolean;
};

export function mountEditionPreviews() {
  const canvases = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-motion-scene]')];
  if (!canvases.length || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll<HTMLElement>('[data-premium-shelf]')];
  const reels = canvases.map((canvas): Reel => ({
    canvas, shell: canvas.parentElement!, section: canvas.closest<HTMLElement>('[data-premium-shelf]')!,
    visible: false, scale: 0, start: -1,
  }));
  const byCanvas = new Map(reels.map((r) => [r.canvas, r]));
  const assets: AssetMap = new Map();
  const paused = new Set<HTMLElement>();
  let fontSheet: Promise<void> | undefined;
  let frame = 0;
  let selected: Reel | undefined;
  let hover: Reel | undefined;
  let scrollTimer = 0;
  let prev = 0;
  // The gallery engine is shared with the editor and exporters. The still
  // image is preserved for search, reduced motion, and browsers without JS.
  function warm(r: Reel) {
    if (r.loading) return r.loading;
    r.loading = (async () => {
      const scene: Scene = JSON.parse(r.canvas.dataset.motionScene!);
      if (!fontSheet) fontSheet = new Promise((resolve) => {
        if (document.querySelector('link[href="/fonts/fonts.css"]')) return resolve();
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/fonts/fonts.css';
        link.onload = link.onerror = () => resolve();
        document.head.append(link);
      });
      const text = scene.elements.filter((e) => e.type === 'text');
      await Promise.all([loadAssets(scene, assets), fontSheet.then(() => ensureFonts(text.map((e) => e.font), text.map((e) => e.text).join(' ')))]);
      if (sceneAssetUrls(scene).some((path) => !assets.has(path))) return;
      const ctx = r.canvas.getContext('2d', { alpha: false });
      if (!ctx) return;
      r.ctx = ctx;
      r.scene = scene;
      size(r);
      kick();
    })().catch(() => { /* retain the still cover when motion cannot render */ }).finally(() => { r.failed = !r.scene; });
  }
  function size(r: Reel) {
    if (!r.scene) return;
    const w = Math.min(mobile.matches ? 220 : 300, Math.round(r.canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.3)));
    if (w < 4) return;
    const h = Math.round(w * r.scene.h / r.scene.w);
    if (r.canvas.width === w && r.canvas.height === h && r.scale) return;
    r.canvas.width = w;
    r.canvas.height = h;
    r.scale = w / r.scene.w;
  }
  const enabled = (section: HTMLElement) => !reduced.matches && !paused.has(section);
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!selected) return;
    selected.start = -1;
    delete selected.canvas.dataset.motionPlaying;
    delete selected.shell.dataset.motionReady;
    selected = undefined;
  }
  function select() {
    if (document.hidden || scrollTimer || reduced.matches) { reset(); return; }
    let best: Reel | undefined, distance = Infinity;
    const focused = document.activeElement;
    for (const r of reels) {
      if (!r.visible || r.failed || !enabled(r.section)) continue;
      if (r === hover || r.shell.closest('a') === focused) { best = r; break; }
      const box = r.shell.getBoundingClientRect();
      const score = Math.hypot(box.top + box.height / 2 - innerHeight / 2, (box.left + box.width / 2 - innerWidth / 2) * .22);
      if (score < distance) { best = r; distance = score; }
    }
    if (best !== selected) { reset(); selected = best; }
    kick();
  }
  const mobile = matchMedia('(pointer: coarse)');
  function kick() {
    if (!frame && selected && !selected.failed && !scrollTimer && !document.hidden && enabled(selected.section)) frame = requestAnimationFrame(tick);
  }
  function tick(now: number) {
    frame = 0;
    const r = selected;
    if (!r || scrollTimer || document.hidden || !enabled(r.section)) return;
    if (!r.scene || !r.scale) { if (!r.loading) void warm(r); return; }
    if (r.start < 0) r.start = now;
    const t = (now - r.start) / 1000, duration = r.scene.duration ?? 8;
    if (t > duration + .45) {
      delete r.canvas.dataset.motionPlaying;
      delete r.shell.dataset.motionReady;
      return;
    }
    if (now - prev >= (mobile.matches ? 100 : 72)) {
      prev = now;
      renderScene(r.ctx!, r.scene, { assets, scale: r.scale, t: Math.min(duration, t + .12) });
      r.shell.dataset.motionReady = 'true';
      r.canvas.dataset.motionPlaying = 'true';
    }
    kick();
  }
  function refreshUI() {
    for (const s of sections) {
      const button = s.querySelector<HTMLButtonElement>('[data-motion-toggle]')!;
      button.hidden = reduced.matches;
      button.setAttribute('aria-pressed', String(enabled(s)));
      button.querySelector<HTMLElement>('span')!.textContent = enabled(s) ? 'Pause previews' : 'Play previews';
    }
    select();
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) byCanvas.get(e.target as HTMLCanvasElement)!.visible = e.isIntersecting && e.intersectionRatio >= .60;
    if (!scrollTimer) select();
  }, { threshold: [.60] });
  function idle() {
    if (!scrollTimer) reset();
    else clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => { scrollTimer = 0; select(); }, 240);
  }
  document.addEventListener('scroll', idle, { passive: true, capture: true });
  window.addEventListener('resize', idle, { passive: true });
  document.addEventListener('focusin', select);
  for (const r of reels) {
    io.observe(r.canvas);
    const link = r.shell.closest('a')!;
    link.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') { hover = r; select(); } });
    link.addEventListener('pointerleave', () => { if (hover === r) { hover = undefined; select(); } });
  }
  const ro = new ResizeObserver((entries) => {
    for (const { target } of entries) size(byCanvas.get(target as HTMLCanvasElement)!);
    kick();
  });
  for (const r of reels) ro.observe(r.canvas);
  for (const s of sections) s.querySelector('[data-motion-toggle]')?.addEventListener('click', () => {
    if (enabled(s)) paused.add(s);
    else paused.delete(s);
    refreshUI();
  });
  reduced.addEventListener('change', refreshUI);
  document.addEventListener('visibilitychange', select);
  refreshUI();
}
