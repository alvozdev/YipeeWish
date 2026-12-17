import { ambientCycleSeconds } from '../lib/scene-duration';
/**
 * Canvas 2D renderer for scenes. Used by the editor, the recipient page and
 * every export path. Deterministic for a given (scene, t, assets).
 */
import { elementState, glyphState, GLYPH_ANIMS, easeOutCubic, clamp, type ElState } from './anim';
import { cssLinearEndpoints, frameMarks, patternMarks, shapePath, type Mark } from './geometry';
import { drawEffect } from './particles';
import type { El, Fill, ImageEl, Scene, ShapeEl, TextEl, EffectLayer, AnimSpec } from './types';
import { fontStack } from './fonts';

export type AssetMap = Map<string, CanvasImageSource & { width: number; height: number }>;

const pathCache = new Map<string, Path2D>();
function p2d(d: string): Path2D {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
}

type AnyCanvas = { width: number; height: number; getContext(k: '2d'): unknown };
/** Scratch canvas for per-element compositing (glint, 3D shading). */
function scratchCanvas(w: number, h: number): AnyCanvas | null {
  const g = globalThis as unknown as { OffscreenCanvas?: new (w: number, h: number) => AnyCanvas; document?: Document; __ywCanvas?: (w: number, h: number) => AnyCanvas };
  if (g.__ywCanvas) return g.__ywCanvas(w, h);
  if (g.OffscreenCanvas) return new g.OffscreenCanvas(w, h);
  if (g.document) {
    const c = g.document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c as unknown as AnyCanvas;
  }
  return null;
}

/** Light band used by the glint loop and the shine effect. */
function glintGradient(ctx: CanvasRenderingContext2D, w: number, h: number, pos: number) {
  const span = w + h;
  const x = -w / 2 - h + span * 1.2 * pos;
  const g = ctx.createLinearGradient(x, -h / 2, x + h * 0.9, h / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.0)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  return g;
}

export function makeFillStyle(ctx: CanvasRenderingContext2D, f: Fill, x: number, y: number, w: number, h: number) {
  if (f.type === 'solid') return f.color;
  if (f.type === 'linear') {
    const e = cssLinearEndpoints(f.angle, w, h);
    const g = ctx.createLinearGradient(x + e.x0, y + e.y0, x + e.x1, y + e.y1);
    for (const [o, c] of f.stops) g.addColorStop(o, c);
    return g;
  }
  const cx = x + f.cx * w;
  const cy = y + f.cy * h;
  // CSS "circle farthest-corner" radius.
  const rad = Math.max(
    Math.hypot(cx - x, cy - y),
    Math.hypot(x + w - cx, cy - y),
    Math.hypot(cx - x, y + h - cy),
    Math.hypot(x + w - cx, y + h - cy),
  );
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
  for (const [o, c] of f.stops) g.addColorStop(o, c);
  return g;
}

export function drawMarks(ctx: CanvasRenderingContext2D, marks: Mark[]) {
  for (const m of marks) {
    ctx.globalAlpha = m.a;
    switch (m.k) {
      case 'circle':
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'rect':
        ctx.save();
        ctx.fillStyle = m.color;
        ctx.translate(m.x, m.y);
        ctx.rotate((m.rot * Math.PI) / 180);
        if (m.rr && ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(-m.w / 2, -m.h / 2, m.w, m.h, m.rr);
          ctx.fill();
        } else ctx.fillRect(-m.w / 2, -m.h / 2, m.w, m.h);
        ctx.restore();
        break;
      case 'path':
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate((m.rot * Math.PI) / 180);
        ctx.scale(m.s, m.s);
        ctx.translate(-50, -50);
        if (m.d.includes('Z')) {
          ctx.fillStyle = m.color;
          ctx.fill(p2d(m.d));
        } else {
          ctx.strokeStyle = m.color;
          ctx.lineWidth = 4 / m.s;
          ctx.lineCap = 'round';
          ctx.stroke(p2d(m.d));
        }
        ctx.restore();
        break;
      case 'line':
        ctx.strokeStyle = m.color;
        ctx.lineWidth = m.lw;
        ctx.lineCap = 'round';
        ctx.setLineDash(m.dash ? [m.dash, m.dash] : []);
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      case 'wave': {
        ctx.strokeStyle = m.color;
        ctx.lineWidth = m.lw;
        ctx.beginPath();
        const W = ctx.canvas.width * 4;
        for (let x = -m.len; x <= W; x += 8) {
          const y = m.y + Math.sin((x / m.len) * Math.PI * 2) * m.amp;
          if (x === -m.len) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        break;
      }
    }
  }
  ctx.globalAlpha = 1;
}

/* ---------------------------- Text layout ---------------------------- */

export interface TextLayout {
  lines: string[];
  size: number;
  lineH: number;
}

const segmenter: Intl.Segmenter | null =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;

function tokens(s: string): string[] {
  // Word segmentation works for CJK/Thai (no spaces) as well as Latin scripts.
  const raw = segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : s.split(/(\s+)/);
  // Never start a line with closing punctuation ("!", "?", "。", "، "…): glue it to the previous token.
  const out: string[] = [];
  for (const tok of raw) {
    if (out.length && /^[!?.,;:)\]}»”’%…。、，！？：；）」』،؟]+$/u.test(tok)) out[out.length - 1] += tok;
    else out.push(tok);
  }
  return out;
}

export function setFont(ctx: CanvasRenderingContext2D, el: TextEl, size: number) {
  ctx.font = `${el.italic ? 'italic ' : ''}${el.weight ?? 400} ${size}px ${fontStack(el.font)}`;
  try {
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${((el.letterSpacing ?? 0) * size).toFixed(2)}px`;
  } catch {
    /* older browsers */
  }
}

export function layoutText(ctx: CanvasRenderingContext2D, el: TextEl): TextLayout {
  const text = el.uppercase ? el.text.toLocaleUpperCase() : el.text;
  let size = el.size;
  const lhMul = el.lineHeight ?? 1.15;
  for (let iter = 0; iter < 24; iter++) {
    setFont(ctx, el, size);
    const lines: string[] = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const tok of tokens(para)) {
        const test = line + tok;
        if (line && ctx.measureText(test.trimEnd()).width > el.w) {
          lines.push(line.trimEnd());
          line = tok.trimStart();
        } else line = test;
      }
      lines.push(line.trimEnd());
    }
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const total = lines.length * size * lhMul;
    if ((total <= el.h && widest <= el.w * 1.001) || size <= 8) return { lines, size, lineH: size * lhMul };
    size *= 0.92;
  }
  return { lines: [text], size, lineH: size * lhMul };
}

/* ----------------------------- Drawing ------------------------------- */

function maskPath(ctx: CanvasRenderingContext2D, mask: ImageEl['mask'], w: number, h: number) {
  ctx.beginPath();
  switch (mask) {
    case 'circle':
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      return;
    case 'rounded':
    case 'polaroid':
      if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.08);
      else ctx.rect(-w / 2, -h / 2, w, h);
      return;
    case 'heart':
    case 'arch':
    case 'star': {
      const d = shapePath(mask, 1)!;
      const m = new DOMMatrix().translate(-w / 2, -h / 2).scale(w / 100, h / 100);
      const p = new Path2D();
      p.addPath(p2d(d), m);
      ctx.clip(p);
      return;
    }
    default:
      ctx.rect(-w / 2, -h / 2, w, h);
  }
}

function drawImageCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, el: ImageEl, w: number, h: number) {
  const iw = (img as HTMLImageElement).naturalWidth || img.width;
  const ih = (img as HTMLImageElement).naturalHeight || img.height;
  const zoom = el.zoom ?? 1;
  const s = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * s;
  const dh = ih * s;
  const fx = el.fx ?? 0.5;
  const fy = el.fy ?? 0.5;
  const dx = -w / 2 - (dw - w) * fx;
  const dy = -h / 2 - (dh - h) * fy;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawShape(ctx: CanvasRenderingContext2D, el: ShapeEl) {
  const { w, h } = el;
  ctx.fillStyle = makeFillStyle(ctx, el.fill, -w / 2, -h / 2, w, h);
  const d = shapePath(el.shape, el.seed);
  ctx.beginPath();
  let path: Path2D | null = null;
  if (d) {
    path = new Path2D();
    path.addPath(p2d(d), new DOMMatrix().translate(-w / 2, -h / 2).scale(w / 100, h / 100));
  } else if (el.shape === 'circle') ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  else if (el.shape === 'line') ctx.rect(-w / 2, -Math.max(2, h) / 2, w, Math.max(2, h));
  else if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, el.radius ?? 0);
  else ctx.rect(-w / 2, -h / 2, w, h);
  if (path) ctx.fill(path);
  else ctx.fill();
  if (el.stroke && el.stroke.width > 0) {
    ctx.strokeStyle = el.stroke.color;
    ctx.lineWidth = el.stroke.width;
    if (path) ctx.stroke(path);
    else ctx.stroke();
  }
}

const JOINING = /[\u0600-\u06FF\u0750-\u077F\u0900-\u097F\u0980-\u09FF\u0E00-\u0E7F]/;
const graphemes: Intl.Segmenter | null =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

/** Split a line into animation units: graphemes, or words for joining scripts. */
function glyphUnits(line: string): string[] {
  if (JOINING.test(line)) return line.split(/(\s+)/).filter(Boolean);
  return graphemes ? Array.from(graphemes.segment(line), (g) => g.segment) : Array.from(line);
}

interface TextPaint {
  reveal: number;
  t: number;
  anim?: AnimSpec;
  index: number;
  /** Extra overlay pass: glint gradient or 3D shade. */
  overlay?: string | CanvasGradient | null;
}

function paintRun(ctx: CanvasRenderingContext2D, el: TextEl, s: string, x: number, y: number, overlay?: string | CanvasGradient | null) {
  if (el.shadow) {
    ctx.shadowColor = el.shadow.color;
    ctx.shadowBlur = el.shadow.blur;
    ctx.shadowOffsetX = el.shadow.x;
    ctx.shadowOffsetY = el.shadow.y;
  }
  if (el.stroke && el.stroke.width > 0) {
    ctx.strokeStyle = el.stroke.color;
    ctx.lineWidth = el.stroke.width * 2;
    ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y);
    ctx.shadowColor = 'transparent';
  }
  ctx.fillStyle = el.color;
  ctx.fillText(s, x, y);
  ctx.shadowColor = 'transparent';
  if (overlay) {
    ctx.fillStyle = overlay;
    ctx.fillText(s, x, y);
  }
}

function drawText(ctx: CanvasRenderingContext2D, el: TextEl, paint: TextPaint) {
  const lay = layoutText(ctx, el);
  setFont(ctx, el, lay.size);
  const align = el.align ?? 'center';
  ctx.textBaseline = 'middle';
  const total = lay.lines.length * lay.lineH;
  const glyphMode = paint.anim?.in && GLYPH_ANIMS.has(paint.anim.in) && Number.isFinite(paint.t);
  if (glyphMode) {
    const kind = paint.anim!.in!;
    const delay = paint.anim!.delay ?? 0;
    const dur = paint.anim!.dur ?? 1.2;
    const units = lay.lines.map(glyphUnits);
    const n = units.reduce((a, u) => a + u.length, 0);
    let k = 0;
    ctx.textAlign = 'left';
    lay.lines.forEach((line, li) => {
      const lw = ctx.measureText(line).width;
      const x0 = align === 'center' ? -lw / 2 : align === 'left' ? -el.w / 2 : el.w / 2 - lw;
      const y = -total / 2 + lay.lineH * (li + 0.5);
      let prefix = '';
      for (const u of units[li]) {
        const off = ctx.measureText(prefix).width;
        const gw = ctx.measureText(u).width;
        prefix += u;
        const gs = glyphState(kind, paint.t, delay, dur, k++, n, lay.size, paint.index + 1);
        if (gs.alpha <= 0.001 || !u.trim()) continue;
        ctx.save();
        ctx.globalAlpha *= gs.alpha;
        ctx.translate(x0 + off + gw / 2 + gs.dx, y + gs.dy);
        ctx.rotate((gs.rot * Math.PI) / 180);
        ctx.scale(gs.scale, gs.scale);
        paintRun(ctx, el, u, -gw / 2, 0, paint.overlay);
        ctx.restore();
      }
    });
    return;
  }
  ctx.textAlign = align;
  const x = align === 'center' ? 0 : align === 'left' ? -el.w / 2 : el.w / 2;
  let chars = Infinity;
  if (paint.reveal < 1) {
    const all = lay.lines.join('').length;
    chars = Math.floor(all * paint.reveal);
  }
  lay.lines.forEach((line, i) => {
    let ln = line;
    if (chars !== Infinity) {
      ln = Array.from(line).slice(0, Math.max(0, chars)).join('');
      chars -= Array.from(line).length;
    }
    if (!ln) return;
    const y = -total / 2 + lay.lineH * (i + 0.5);
    paintRun(ctx, el, ln, x, y, paint.overlay);
  });
}

/** Draw an image with a glint sweep or shade composited onto its own pixels only. */
function drawImageWithOverlay(ctx: CanvasRenderingContext2D, img: CanvasImageSource, w: number, h: number, st: ElState) {
  const m = ctx.getTransform();
  const k = Math.max(0.05, Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)));
  const pw = Math.min(1024, Math.ceil(w * k)), ph = Math.min(1024, Math.ceil(h * k));
  const cv = pw > 1 && ph > 1 ? scratchCanvas(pw, ph) : null;
  const x = cv?.getContext('2d') as CanvasRenderingContext2D | null;
  if (!cv || !x) {
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    return;
  }
  x.drawImage(img, 0, 0, pw, ph);
  x.globalCompositeOperation = 'source-atop';
  if (st.shade > 0.01) {
    x.fillStyle = `rgba(20,10,40,${(st.shade * 0.7).toFixed(3)})`;
    x.fillRect(0, 0, pw, ph);
  }
  if (st.glint >= 0) {
    x.save();
    x.translate(pw / 2, ph / 2);
    x.fillStyle = glintGradient(x, pw, ph, st.glint);
    x.fillRect(-pw / 2, -ph / 2, pw, ph);
    x.restore();
  }
  ctx.drawImage(cv as unknown as CanvasImageSource, -w / 2, -h / 2, w, h);
}

export function drawElement(ctx: CanvasRenderingContext2D, el: El, t: number, assets: AssetMap, index: number, loopLen = 8) {
  const st = elementState(el.anim, t, Math.max(el.w, el.h), index, loopLen);
  if (st.alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = (el.opacity ?? 1) * st.alpha;
  ctx.translate(el.x + st.dx, el.y + st.dy);
  ctx.rotate((((el.rot ?? 0) + st.rot) * Math.PI) / 180);
  if (st.skew) ctx.transform(1, 0, st.skew, 1, 0, 0);
  ctx.scale(st.scale * st.sx * (el.flipX ? -1 : 1), st.scale * st.sy);
  if (st.blur > 0.3) ctx.filter = `blur(${st.blur.toFixed(1)}px)`;
  switch (el.type) {
    case 'text': {
      let overlay: string | CanvasGradient | null = null;
      if (st.glint >= 0) overlay = glintGradient(ctx, el.w, el.h, st.glint);
      else if (st.shade > 0.01) overlay = `rgba(20,10,40,${(st.shade * 0.6).toFixed(3)})`;
      drawText(ctx, el, { reveal: st.reveal, t, anim: el.anim, index, overlay });
      break;
    }
    case 'sticker': {
      const img = assets.get(el.src);
      if (img) {
        if (st.glint >= 0 || st.shade > 0.01) drawImageWithOverlay(ctx, img, el.w, el.h, st);
        else ctx.drawImage(img, -el.w / 2, -el.h / 2, el.w, el.h);
      }
      break;
    }
    case 'shape':
      drawShape(ctx, el);
      break;
    case 'image': {
      const img = assets.get(el.src);
      const pad = el.mask === 'polaroid' ? Math.min(el.w, el.h) * 0.05 : 0;
      if (el.mask === 'polaroid') {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.25)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#fff';
        ctx.fillRect(-el.w / 2 - pad, -el.h / 2 - pad, el.w + pad * 2, el.h + pad * 5);
        ctx.restore();
      }
      ctx.save();
      maskPath(ctx, el.mask, el.w, el.h);
      ctx.clip();
      if (img) drawImageCover(ctx, img, el, el.w, el.h);
      else {
        ctx.fillStyle = 'rgba(127,127,127,0.25)';
        ctx.fillRect(-el.w / 2, -el.h / 2, el.w, el.h);
      }
      ctx.restore();
      if (el.border && el.border.width > 0) {
        ctx.strokeStyle = el.border.color;
        ctx.lineWidth = el.border.width;
        maskPath(ctx, el.mask === 'heart' || el.mask === 'arch' || el.mask === 'star' ? 'rounded' : el.mask, el.w, el.h);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

export interface RenderOptions {
  /** Seconds since start; Infinity = final still. */
  t?: number;
  /** Output scale (pixels per scene unit). */
  scale?: number;
  assets?: AssetMap;
  /** Skip ambient particles (e.g. reduced motion). */
  noEffect?: boolean;
  /** Include only explicitly placed effects in a still, at one fixed pose. */
  stillLayeredEffects?: boolean;
  /** Draw only background layers (used for thumbnails/screens behind text). */
  bgOnly?: boolean;
}

/** Camera offset for a time: x/y in scene units at depth 1, zoom at depth 1. */
export function cameraAt(scene: Scene, t: number): { x: number; y: number; zoom: number } {
  const cam = scene.camera ?? 'none';
  if (cam === 'none' || !Number.isFinite(t)) return { x: 0, y: 0, zoom: 0 };
  const T = ambientCycleSeconds(scene.duration);
  const u = Math.min(scene.w, scene.h) / 1000;
  const ph = (Math.PI * 2 * t) / T;
  if (cam === 'push') {
    const e = easeOutCubic(clamp(t / 2.8));
    return { x: 0, y: 46 * u * (1 - e), zoom: 0.14 * (1 - e) };
  }
  if (cam === 'parallax') return { x: Math.sin(ph) * 22 * u, y: Math.cos(ph) * 12 * u, zoom: 0 };
  return { x: Math.sin(ph) * 36 * u, y: Math.sin(ph * 2) * 6 * u, zoom: 0.03 * Math.sin(ph * 2) };
}

/** Effect layers of a scene, honouring the legacy single `effect`. */
export function sceneEffects(scene: Scene): EffectLayer[] {
  if (scene.effects) return scene.effects;
  return scene.effect && scene.effect !== 'none' ? [{ kind: scene.effect }] : [];
}

export function renderScene(ctx: CanvasRenderingContext2D, scene: Scene, opts: RenderOptions = {}) {
  const { t = Infinity, scale = 1, assets = new Map(), noEffect = false } = opts;
  const { w, h } = scene;
  const T = ambientCycleSeconds(scene.duration);
  const cam = cameraAt(scene, t);
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  // Background sits far away: it barely moves, which is what sells the depth.
  ctx.save();
  if (cam.zoom || cam.x || cam.y) {
    const bz = 1 + cam.zoom * 0.25 + 0.02 * Math.min(1, Math.abs(cam.x) + Math.abs(cam.y));
    ctx.translate(w / 2 - cam.x * 0.15, h / 2 - cam.y * 0.15);
    ctx.scale(bz, bz);
    ctx.translate(-w / 2, -h / 2);
  }
  ctx.fillStyle = makeFillStyle(ctx, scene.bg, 0, 0, w, h);
  ctx.fillRect(-w * 0.1, -h * 0.1, w * 1.2, h * 1.2);
  if (scene.pattern) drawMarks(ctx, patternMarks(scene.pattern, w, h));
  ctx.restore();
  const behind: (() => void)[] = [];
  const front: (() => void)[] = [];
  const after = new Map<string, (() => void)[]>();
  if (!opts.bgOnly && !noEffect) {
    const effectTime = opts.stillLayeredEffects ? T * 0.11 : t;
    const layers = sceneEffects(scene);
    if (layers.length && Number.isFinite(effectTime)) {
      const ids = layers.some((layer) => layer.plane === 'after') ? new Set(scene.elements.map((el) => el.id)) : null;
      layers.forEach((layer, i) => {
        if (opts.stillLayeredEffects && !layer.plane) return;
        const draw = () => drawEffect(ctx, layer, w, h, effectTime, T, 11 + i * 17);
        if (layer.plane === 'behind') behind.push(draw);
        else if (layer.plane === 'after' && layer.after && ids?.has(layer.after)) {
          if (!after.has(layer.after)) after.set(layer.after, []);
          after.get(layer.after)!.push(draw);
        } else front.push(draw);
      });
    }
  }
  for (const draw of behind) draw();
  if (scene.frame) drawMarks(ctx, frameMarks(scene.frame, w, h));
  if (!opts.bgOnly) {
    const n = scene.elements.length;
    scene.elements.forEach((el, i) => {
      if (!cam.zoom && !cam.x && !cam.y) drawElement(ctx, el, t, assets, i, T);
      else {
        const z = el.z ?? (el.type === 'shape' ? 0.2 : 0.35 + 0.65 * (n > 1 ? i / (n - 1) : 1));
        const k = 1 + cam.zoom * z;
        ctx.save();
        ctx.translate(w / 2 + cam.x * z, h / 2 + cam.y * z);
        ctx.scale(k, k);
        ctx.translate(-w / 2, -h / 2);
        drawElement(ctx, el, t, assets, i, T);
        ctx.restore();
      }
      const anchored = after.get(el.id);
      if (anchored) {
        for (const draw of anchored) draw();
        after.delete(el.id);
      }
    });
    for (const draw of front) draw();
  }
  ctx.restore();
}

/** Collect every image/sticker URL a scene needs. */
export function sceneAssetUrls(scene: Scene): string[] {
  const s = new Set<string>();
  for (const el of scene.elements) if (el.type === 'sticker' || el.type === 'image') s.add(el.src);
  return [...s];
}

/** Browser-only: load assets for a scene. */
export async function loadAssets(scene: Scene, cache: AssetMap = new Map()): Promise<AssetMap> {
  await Promise.all(
    sceneAssetUrls(scene)
      .filter((u) => !cache.has(u))
      .map(
        (u) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.decoding = 'async';
            img.onload = () => {
              cache.set(u, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = u;
          }),
      ),
  );
  return cache;
}
