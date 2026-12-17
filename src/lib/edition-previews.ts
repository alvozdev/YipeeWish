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
  priorElapsed: number;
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
    visible: false, scale: 0, start: -1, priorElapsed: 0,
  }));
  const byCanvas = new Map(reels.map((r) => [r.canvas, r]));
  const assets: AssetMap = new Map();
  const paused = new Set<HTMLElement>();
  let preference: boolean | undefined;
  let fontSheet: Promise<void> | undefined;
  let frame = 0;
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
    const w = Math.min(325, Math.round(r.canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5)));
    if (w < 4) return;
    const h = Math.round(w * r.scene.h / r.scene.w);
    if (r.canvas.width === w && r.canvas.height === h && r.scale) return;
    r.canvas.width = w;
    r.canvas.height = h;
    r.scale = w / r.scene.w;
    if (r.shell.dataset.motionReady === 'true') renderScene(r.ctx!, r.scene, { t: r.priorElapsed, scale: r.scale, assets });
  }
  const enabled = (section: HTMLElement) => (preference ?? !reduced.matches) && !paused.has(section);
  function candidates() {
    if (document.hidden) return [];
    return reels.filter((r) => r.visible && !r.failed && enabled(r.section)).slice(0, 4);
  }
  function kick() {
    if (!frame && candidates().length) frame = requestAnimationFrame(tick);
  }
  function tick(now: number) {
    frame = 0;
    const active = candidates();
    for (const r of reels) if (!active.includes(r)) {
      r.start = -1;
      delete r.canvas.dataset.motionPlaying;
    }
    if (now - prev >= 45) {
      prev = now;
      for (const r of active) {
        if (!r.scene || !r.scale) { void warm(r); continue; }
        const duration = r.scene.duration ?? 8;
        if (r.start < 0) r.start = now - r.priorElapsed * 1000;
        let t = (now - r.start) / 1000;
        if (t > duration + .8) { r.start = now; t = 0; }
        r.priorElapsed = t;
        renderScene(r.ctx!, r.scene, { assets, scale: r.scale, t: Math.min(duration, t + .12) });
        r.shell.dataset.motionReady = 'true';
        r.canvas.dataset.motionPlaying = 'true';
      }
    }
    if (active.length) kick();
  }
  function refreshUI() {
    for (const s of sections) {
      const button = s.querySelector<HTMLButtonElement>('[data-motion-toggle]')!;
      button.hidden = false;
      button.setAttribute('aria-pressed', String(enabled(s)));
      button.querySelector<HTMLElement>('span')!.textContent = enabled(s) ? 'Pause previews' : 'Play previews';
    }
    for (const r of reels) if (!enabled(r.section)) {
      r.start = -1;
      delete r.canvas.dataset.motionPlaying;
      if (preference == null && reduced.matches) delete r.shell.dataset.motionReady;
    }
    kick();
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const r = byCanvas.get(e.target as HTMLCanvasElement)!;
      r.visible = e.isIntersecting && e.intersectionRatio >= .12;
      if (!r.visible) { r.start = -1; delete r.canvas.dataset.motionPlaying; }
    }
    kick();
  }, { threshold: [.12] });
  const ro = new ResizeObserver((entries) => {
    for (const { target } of entries) size(byCanvas.get(target as HTMLCanvasElement)!);
  });
  for (const r of reels) { io.observe(r.canvas); ro.observe(r.canvas); }
  for (const s of sections) s.querySelector('[data-motion-toggle]')?.addEventListener('click', () => {
    if (enabled(s)) paused.add(s);
    else {
      if (reduced.matches && preference !== true) {
        // An explicit Play lets this shelf move without enabling the others.
        for (const other of sections) if (other !== s) paused.add(other);
        preference = true;
      }
      paused.delete(s);
    }
    refreshUI();
  });
  reduced.addEventListener('change', () => {
    preference = undefined;
    for (const r of reels) { r.start = -1; r.priorElapsed = 0; }
    refreshUI();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const r of reels) { r.start = -1; delete r.canvas.dataset.motionPlaying; }
    else kick();
  });
  refreshUI();
}
