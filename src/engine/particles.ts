/**
 * Ambient particle effects.
 *
 * Every frame is a pure function of (seed, t): nothing is simulated step by
 * step, so an export at any frame rate is reproducible and the loop is
 * seamless at t = duration. To keep that promise, every periodic term uses a
 * whole number of cycles per loop (see `cyc`), and every fall or rise covers
 * a whole number of screen heights per loop.
 *
 * Realism comes from four things that cheap particle effects skip:
 *  - depth: each particle has a z (0 far, 1 near) that sets its size, speed,
 *    opacity and focus, and particles are drawn far to near;
 *  - depth of field: particles away from the focal plane are drawn from
 *    pre-blurred sprites, so the blur costs nothing per frame;
 *  - light: paper, foil, latex and petals are shaded by how they face the
 *    light as they tumble in 3D, metal catches specular glints, lights add up;
 *  - physics: drag, flutter, gravity and lag are written in closed form.
 *
 * Sprites are rendered once per (shape, colour, blur) and then stamped with
 * drawImage, which the browser runs on the GPU.
 */
import { HEART_PATH, LANTERN_PATH, SNOWFLAKE_PATH, rng } from './geometry';
import type { Effect, EffectLayer } from './types';

const TAU = Math.PI * 2;
const FESTIVE = ['#ff5a7a', '#ffc53d', '#4cc9f0', '#7b61ff', '#2ec27e', '#ff8a3d', '#ff7ad9'];

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const pathCache = new Map<string, Path2D>();
function p2d(d: string): Path2D {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
}

/** Wrap value into [0, m). */
const wrap = (v: number, m: number) => ((v % m) + m) % m;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function hexRgb(hex: string): [number, number, number] | null {
  let m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) {
    const s = /^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(hex);
    if (!s) return null;
    m = ['', s[1] + s[1] + s[2] + s[2] + s[3] + s[3]] as unknown as RegExpExecArray;
  }
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const shadeCache = new Map<string, string>();
/** Shade a hex colour towards white (k>0) or black (k<0). Cached. */
function shade(hex: string, k: number): string {
  const kq = Math.round(k * 40) / 40;
  const key = hex + '|' + kq;
  let out = shadeCache.get(key);
  if (out) return out;
  const c = hexRgb(hex);
  if (!c) return hex;
  const ch = (v: number) => Math.round(kq >= 0 ? v + (255 - v) * kq : v * (1 + kq));
  out = `#${((1 << 24) | (ch(c[0]) << 16) | (ch(c[1]) << 8) | ch(c[2])).toString(16).slice(1)}`;
  if (shadeCache.size > 4000) shadeCache.clear();
  shadeCache.set(key, out);
  return out;
}

function rgba(hex: string, a: number): string {
  const c = hexRgb(hex) ?? [255, 255, 255];
  return `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
}

/** Integer hash → [0,1). Used for crackle and flicker that must stay deterministic. */
function hash01(a: number, b: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/* ------------------------------------------------------------------ */
/* Sprites                                                             */
/* ------------------------------------------------------------------ */

type AnyCanvas = { width: number; height: number; getContext(k: '2d'): unknown };
type Img = CanvasImageSource;
type Ctx = CanvasRenderingContext2D;

function mk(w: number, h: number): AnyCanvas | null {
  const g = globalThis as unknown as {
    OffscreenCanvas?: new (w: number, h: number) => AnyCanvas;
    document?: Document;
    __ywCanvas?: (w: number, h: number) => AnyCanvas;
  };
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

let filterOk: boolean | null = null;
function canFilter(x: Ctx): boolean {
  if (filterOk === null) {
    try {
      x.filter = 'blur(2px)';
      filterOk = x.filter === 'blur(2px)';
      x.filter = 'none';
    } catch {
      filterOk = false;
    }
  }
  return filterOk;
}

/** Gaussian-looking blur that also works where ctx.filter does not (Safari). */
function blurred(src: AnyCanvas, S: number, px: number): AnyCanvas {
  const c = mk(S, S);
  if (!c) return src;
  const x = c.getContext('2d') as Ctx;
  if (canFilter(x)) {
    x.filter = `blur(${px.toFixed(1)}px)`;
    x.drawImage(src as unknown as Img, 0, 0);
    x.filter = 'none';
    return c;
  }
  // Down-sample twice, then scale back up with smoothing.
  const f = Math.max(2, Math.round(px / 1.3));
  const s1 = Math.max(2, Math.round(S / Math.sqrt(f)));
  const s2 = Math.max(2, Math.round(S / f));
  const a = mk(s1, s1);
  const b = mk(s2, s2);
  if (!a || !b) return src;
  const ax = a.getContext('2d') as Ctx;
  const bx = b.getContext('2d') as Ctx;
  ax.imageSmoothingQuality = 'high';
  bx.imageSmoothingQuality = 'high';
  x.imageSmoothingQuality = 'high';
  ax.drawImage(src as unknown as Img, 0, 0, s1, s1);
  bx.drawImage(a as unknown as Img, 0, 0, s2, s2);
  x.drawImage(b as unknown as Img, 0, 0, S, S);
  return c;
}

const SPR = new Map<string, AnyCanvas | null>();
/**
 * A square sprite of S px, painted once. blur 1 and 2 are depth-of-field
 * versions made from the sharp one. Painters keep the subject inside the
 * middle ~62% so the blur has room.
 */
function sprite(key: string, S: number, blur: number, paint: (x: Ctx, S: number) => void): Img | null {
  const k = `${key}|${S}|${blur}`;
  if (SPR.has(k)) return SPR.get(k) as unknown as Img | null;
  if (SPR.size > 700) SPR.clear();
  let c: AnyCanvas | null;
  if (blur <= 0) {
    c = mk(S, S);
    if (c) paint(c.getContext('2d') as Ctx, S);
  } else {
    const base = sprite(key, S, 0, paint) as unknown as AnyCanvas | null;
    c = base ? blurred(base, S, S * (blur === 1 ? 0.028 : 0.065)) : null;
  }
  SPR.set(k, c);
  return c as unknown as Img | null;
}

/** Depth of field: z near 0.5 is in focus. */
const dof = (z: number) => {
  const d = Math.abs(z - 0.52);
  return d > 0.4 ? 2 : d > 0.29 ? 1 : 0;
};

/** Places sprites with one setTransform instead of save/translate/rotate/restore. */
class Stamp {
  private B: DOMMatrix | null;
  constructor(private ctx: Ctx) {
    this.B = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
  }
  at(x: number, y: number, rot = 0, sx = 1, sy = 1) {
    const { ctx, B } = this;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const la = c * sx, lb = s * sx, lc = -s * sy, ld = c * sy;
    if (B) {
      ctx.setTransform(B.a * la + B.c * lb, B.b * la + B.d * lb, B.a * lc + B.c * ld, B.b * lc + B.d * ld, B.a * x + B.c * y + B.e, B.b * x + B.d * y + B.f);
    } else {
      ctx.restore();
      ctx.save();
      ctx.transform(la, lb, lc, ld, x, y);
    }
  }
  img(im: Img, x: number, y: number, size: number, rot = 0, sx = 1, sy = 1) {
    this.at(x, y, rot, sx, sy);
    this.ctx.drawImage(im, -size / 2, -size / 2, size, size);
  }
  reset() {
    if (this.B) this.ctx.setTransform(this.B);
  }
}

/* ---------- sprite painters ---------- */

function paintDot(color: string) {
  return (x: Ctx, S: number) => {
    const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, rgba(color, 1));
    g.addColorStop(0.25, rgba(color, 0.85));
    g.addColorStop(0.55, rgba(color, 0.25));
    g.addColorStop(1, rgba(color, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
  };
}

function paintSnow(x: Ctx, S: number) {
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.3);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.92)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
}

function paintCrystal(x: Ctx, S: number) {
  x.translate(S * 0.2, S * 0.2);
  x.scale((S * 0.6) / 100, (S * 0.6) / 100);
  x.strokeStyle = '#ffffff';
  x.lineCap = 'round';
  x.lineWidth = 5;
  x.shadowColor = 'rgba(255,255,255,0.9)';
  x.shadowBlur = S * 0.04;
  x.stroke(p2d(SNOWFLAKE_PATH));
}

/** Lens glint: soft core, two long tapered rays and two short diagonal ones. */
function paintGlint(color: string) {
  return (x: Ctx, S: number) => {
    const c = S / 2;
    const halo = x.createRadialGradient(c, c, 0, c, c, S * 0.3);
    halo.addColorStop(0, rgba(color, 0.55));
    halo.addColorStop(0.35, rgba(color, 0.16));
    halo.addColorStop(1, rgba(color, 0));
    x.fillStyle = halo;
    x.fillRect(0, 0, S, S);
    const ray = (rot: number, len: number, thin: number, a: number) => {
      x.save();
      x.translate(c, c);
      x.rotate(rot);
      x.scale(1, thin);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, len);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.25, rgba(shade(color, 0.6), a * 0.6));
      g.addColorStop(1, rgba(color, 0));
      x.fillStyle = g;
      x.beginPath();
      x.arc(0, 0, len, 0, TAU);
      x.fill();
      x.restore();
    };
    ray(0, S * 0.48, 0.035, 1);
    ray(Math.PI / 2, S * 0.48, 0.035, 1);
    ray(Math.PI / 4, S * 0.22, 0.05, 0.55);
    ray(-Math.PI / 4, S * 0.22, 0.05, 0.55);
    const core = x.createRadialGradient(c, c, 0, c, c, S * 0.06);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = core;
    x.fillRect(0, 0, S, S);
  };
}

function paintHeart(color: string) {
  return (x: Ctx, S: number) => {
    const s = (S * 0.6) / 100;
    x.translate(S * 0.2, S * 0.2);
    x.scale(s, s);
    const heart = p2d(HEART_PATH);
    // Body: lit from the upper left, deep at the lower right.
    const g = x.createRadialGradient(34, 30, 2, 50, 50, 64);
    g.addColorStop(0, shade(color, 0.55));
    g.addColorStop(0.28, shade(color, 0.12));
    g.addColorStop(0.7, color);
    g.addColorStop(1, shade(color, -0.45));
    x.fillStyle = g;
    x.fill(heart);
    x.save();
    x.clip(heart);
    // Rim light from behind on the lower right edge.
    const rim = x.createRadialGradient(40, 36, 40, 50, 48, 58);
    rim.addColorStop(0, 'rgba(255,255,255,0)');
    rim.addColorStop(0.85, 'rgba(255,255,255,0)');
    rim.addColorStop(1, 'rgba(255,255,255,0.28)');
    x.fillStyle = rim;
    x.fillRect(0, 0, 100, 100);
    // Specular highlights on both lobes.
    const spec = (cx: number, cy: number, rx: number, ry: number, rot: number, a: number) => {
      x.save();
      x.translate(cx, cy);
      x.rotate(rot);
      x.scale(1, ry / rx);
      const sg = x.createRadialGradient(0, 0, 0, 0, 0, rx);
      sg.addColorStop(0, `rgba(255,255,255,${a})`);
      sg.addColorStop(0.5, `rgba(255,255,255,${a * 0.35})`);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = sg;
      x.beginPath();
      x.arc(0, 0, rx, 0, TAU);
      x.fill();
      x.restore();
    };
    spec(27, 22, 13, 6, -0.6, 0.95);
    spec(70, 20, 7, 3.5, 0.5, 0.55);
    x.restore();
  };
}

function paintBalloon(color: string) {
  return (x: Ctx, S: number) => {
    const cx = S / 2, cy = S * 0.42, rx = S * 0.24, ry = S * 0.29;
    const g = x.createRadialGradient(cx - rx * 0.38, cy - ry * 0.42, S * 0.01, cx, cy, ry * 1.12);
    g.addColorStop(0, shade(color, 0.7));
    g.addColorStop(0.16, shade(color, 0.22));
    g.addColorStop(0.58, color);
    g.addColorStop(1, shade(color, -0.5));
    x.fillStyle = g;
    x.beginPath();
    // Latex balloons are fuller at the top and pinch to the knot.
    x.moveTo(cx, cy + ry);
    x.bezierCurveTo(cx - rx * 0.55, cy + ry * 0.9, cx - rx * 1.05, cy + ry * 0.35, cx - rx, cy - ry * 0.15);
    x.bezierCurveTo(cx - rx * 0.95, cy - ry * 0.85, cx - rx * 0.45, cy - ry, cx, cy - ry);
    x.bezierCurveTo(cx + rx * 0.45, cy - ry, cx + rx * 0.95, cy - ry * 0.85, cx + rx, cy - ry * 0.15);
    x.bezierCurveTo(cx + rx * 1.05, cy + ry * 0.35, cx + rx * 0.55, cy + ry * 0.9, cx, cy + ry);
    x.closePath();
    x.fill();
    x.save();
    x.clip();
    // Light passing through the latex lights the far edge.
    const tr = x.createRadialGradient(cx + rx * 0.35, cy + ry * 0.55, 0, cx + rx * 0.35, cy + ry * 0.55, rx * 0.9);
    tr.addColorStop(0, rgba(shade(color, 0.35), 0.55));
    tr.addColorStop(1, rgba(color, 0));
    x.fillStyle = tr;
    x.fillRect(0, 0, S, S);
    x.restore();
    // Window reflection and a small secondary highlight.
    x.save();
    x.translate(cx - rx * 0.42, cy - ry * 0.45);
    x.rotate(-0.55);
    x.scale(1, 2.1);
    const sp = x.createRadialGradient(0, 0, 0, 0, 0, rx * 0.2);
    sp.addColorStop(0, 'rgba(255,255,255,0.95)');
    sp.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    sp.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = sp;
    x.beginPath();
    x.arc(0, 0, rx * 0.2, 0, TAU);
    x.fill();
    x.restore();
    x.fillStyle = 'rgba(255,255,255,0.35)';
    x.beginPath();
    x.ellipse(cx + rx * 0.5, cy + ry * 0.38, rx * 0.06, rx * 0.11, -0.4, 0, TAU);
    x.fill();
    // Knot.
    x.fillStyle = shade(color, -0.25);
    x.beginPath();
    x.moveTo(cx, cy + ry - S * 0.004);
    x.lineTo(cx - S * 0.022, cy + ry + S * 0.03);
    x.quadraticCurveTo(cx, cy + ry + S * 0.022, cx + S * 0.022, cy + ry + S * 0.03);
    x.closePath();
    x.fill();
  };
}

function paintBubble(tint: string | null) {
  return (x: Ctx, S: number) => {
    const c = S / 2, R = S * 0.3;
    // Thin-film iridescence on the rim.
    const film = mk(S, S);
    if (film) {
      const f = film.getContext('2d') as Ctx;
      const stops = tint
        ? [tint, shade(tint, 0.5), '#ffffff', shade(tint, -0.2), tint]
        : ['#ff6ad5', '#6ae2ff', '#fff36a', '#7dff9b', '#b08cff', '#ff6ad5'];
      let g: CanvasGradient;
      if (typeof (f as Ctx & { createConicGradient?: unknown }).createConicGradient === 'function') {
        g = f.createConicGradient(0.6, c, c);
      } else {
        g = f.createLinearGradient(c - R, c - R, c + R, c + R);
      }
      stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
      f.fillStyle = g;
      f.beginPath();
      f.arc(c, c, R, 0, TAU);
      f.fill();
      f.globalCompositeOperation = 'destination-in';
      const ring = f.createRadialGradient(c, c, 0, c, c, R);
      ring.addColorStop(0, 'rgba(0,0,0,0.06)');
      ring.addColorStop(0.68, 'rgba(0,0,0,0.1)');
      ring.addColorStop(0.93, 'rgba(0,0,0,0.75)');
      ring.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = ring;
      f.fillRect(0, 0, S, S);
      x.globalAlpha = 0.85;
      x.drawImage(film as unknown as Img, 0, 0);
      x.globalAlpha = 1;
    }
    // Fresnel edge: brighter where the film is seen at a grazing angle.
    const edge = x.createRadialGradient(c, c, R * 0.8, c, c, R);
    edge.addColorStop(0, 'rgba(255,255,255,0)');
    edge.addColorStop(0.85, 'rgba(255,255,255,0.32)');
    edge.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = edge;
    x.beginPath();
    x.arc(c, c, R, 0, TAU);
    x.fill();
    // Window reflection.
    x.strokeStyle = 'rgba(255,255,255,0.85)';
    x.lineCap = 'round';
    x.lineWidth = R * 0.09;
    x.beginPath();
    x.arc(c, c, R * 0.74, Math.PI * 1.08, Math.PI * 1.36);
    x.stroke();
    x.lineWidth = R * 0.06;
    x.beginPath();
    x.arc(c, c, R * 0.74, Math.PI * 1.43, Math.PI * 1.5);
    x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.5)';
    x.beginPath();
    x.arc(c + R * 0.52, c + R * 0.5, R * 0.06, 0, TAU);
    x.fill();
  };
}

function paintLantern(color: string) {
  return (x: Ctx, S: number) => {
    const s = (S * 0.46) / 100;
    x.translate(S * 0.27, S * 0.27);
    x.scale(s, s);
    const body = p2d(LANTERN_PATH);
    // Paper lit from the flame at the bottom opening.
    const g = x.createLinearGradient(0, 0, 0, 100);
    g.addColorStop(0, shade(color, -0.4));
    g.addColorStop(0.35, shade(color, -0.05));
    g.addColorStop(0.75, shade(color, 0.45));
    g.addColorStop(1, shade(color, 0.75));
    x.fillStyle = g;
    x.fill(body);
    x.save();
    x.clip(body);
    const glow = x.createRadialGradient(50, 92, 2, 50, 80, 55);
    glow.addColorStop(0, 'rgba(255,248,214,0.95)');
    glow.addColorStop(0.4, 'rgba(255,214,140,0.45)');
    glow.addColorStop(1, 'rgba(255,200,120,0)');
    x.fillStyle = glow;
    x.fillRect(0, 0, 100, 100);
    // Bamboo ribs show as faint darker lines.
    x.strokeStyle = 'rgba(80,30,0,0.14)';
    x.lineWidth = 1.4;
    for (const rx of [26, 42, 58, 74]) {
      x.beginPath();
      x.moveTo(rx, 4);
      x.quadraticCurveTo(rx + (rx - 50) * 0.35, 52, rx, 100);
      x.stroke();
    }
    x.restore();
    // Flame in the opening.
    const fl = x.createRadialGradient(50, 97, 0, 50, 97, 9);
    fl.addColorStop(0, 'rgba(255,255,240,1)');
    fl.addColorStop(0.5, 'rgba(255,200,90,0.9)');
    fl.addColorStop(1, 'rgba(255,140,40,0)');
    x.fillStyle = fl;
    x.beginPath();
    x.arc(50, 97, 9, 0, TAU);
    x.fill();
  };
}

/** Sakura petal with the notch at the tip and a pale base. */
const SAKURA = 'M50 100 C26 84 10 56 20 26 C26 10 38 4 45 10 L50 20 L55 10 C62 4 74 10 80 26 C90 56 74 84 50 100 Z';
function paintPetal(color: string, light: number) {
  return (x: Ctx, S: number) => {
    const s = (S * 0.6) / 100;
    x.translate(S * 0.2, S * 0.2);
    x.scale(s, s);
    const tone = shade(color, light);
    const g = x.createLinearGradient(50, 100, 50, 0);
    g.addColorStop(0, shade(tone, 0.6));
    g.addColorStop(0.45, shade(tone, 0.15));
    g.addColorStop(1, tone);
    x.fillStyle = g;
    x.fill(p2d(SAKURA));
    x.strokeStyle = rgba(shade(tone, -0.3), 0.18);
    x.lineWidth = 1.2;
    x.beginPath();
    x.moveTo(50, 96);
    x.quadraticCurveTo(48, 60, 50, 26);
    x.stroke();
  };
}

/** Out-of-focus highlight. Six-blade aperture or round, bright rim, colour fringe. */
function paintBokeh(color: string, hex: boolean) {
  return (x: Ctx, S: number) => {
    const c = S / 2, R = S * 0.3;
    const shape = (r: number, ox = 0, oy = 0) => {
      x.beginPath();
      if (!hex) x.arc(c + ox, c + oy, r, 0, TAU);
      else
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.26;
          const px = c + ox + Math.cos(a) * r, py = c + oy + Math.sin(a) * r;
          if (i === 0) x.moveTo(px, py);
          else x.lineTo(px, py);
        }
      x.closePath();
    };
    const g = x.createRadialGradient(c, c, 0, c, c, R);
    g.addColorStop(0, rgba(color, 0.42));
    g.addColorStop(0.7, rgba(color, 0.5));
    g.addColorStop(0.93, rgba(shade(color, 0.35), 0.9));
    g.addColorStop(1, rgba(shade(color, 0.35), 0.75));
    x.fillStyle = g;
    shape(R);
    x.fill();
    // Lateral chromatic aberration on opposite sides of the rim.
    x.globalCompositeOperation = 'lighter';
    x.lineWidth = S * 0.012;
    x.strokeStyle = 'rgba(80,200,255,0.22)';
    shape(R, -S * 0.006, -S * 0.006);
    x.stroke();
    x.strokeStyle = 'rgba(255,90,70,0.22)';
    shape(R, S * 0.006, S * 0.006);
    x.stroke();
  };
}

/** One vertical aurora ray: bright lower edge fading up into a second hue. */
function paintRay(c0: string, c1: string) {
  return (x: Ctx, S: number) => {
    const g = x.createLinearGradient(0, S, 0, 0);
    g.addColorStop(0, rgba(c0, 0));
    g.addColorStop(0.06, rgba(shade(c0, 0.35), 1));
    g.addColorStop(0.3, rgba(c0, 0.75));
    g.addColorStop(0.65, rgba(c1, 0.35));
    g.addColorStop(1, rgba(c1, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    x.globalCompositeOperation = 'destination-in';
    const hz = x.createLinearGradient(0, 0, S, 0);
    hz.addColorStop(0, 'rgba(0,0,0,0)');
    hz.addColorStop(0.5, 'rgba(0,0,0,1)');
    hz.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = hz;
    x.fillRect(0, 0, S, S);
  };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export const EFFECT_INFO: Record<Exclude<Effect, 'none'>, { label: string; tint: boolean }> = {
  confetti: { label: 'Confetti', tint: true },
  snow: { label: 'Snow', tint: true },
  hearts: { label: 'Hearts', tint: true },
  sparkles: { label: 'Sparkles', tint: true },
  balloons: { label: 'Balloons', tint: true },
  petals: { label: 'Petals', tint: true },
  fireworks: { label: 'Fireworks', tint: true },
  bubbles: { label: 'Bubbles', tint: true },
  lanterns: { label: 'Lanterns', tint: true },
  bokeh: { label: 'Bokeh lights', tint: true },
  glitter: { label: 'Glitter', tint: true },
  streamers: { label: 'Streamers', tint: true },
  aurora: { label: 'Aurora', tint: true },
  shine: { label: 'Light sweep', tint: false },
};

/**
 * Draw one effect layer. amount scales the particle count, speed scales the
 * number of whole passes per loop (so t = duration still equals t = 0), size
 * scales every particle, colour replaces the effect's own palette.
 */
export function drawEffect(
  ctx: CanvasRenderingContext2D,
  layerOrKind: EffectLayer | Effect | undefined,
  w: number,
  h: number,
  t: number,
  duration = 8,
  seed = 11,
) {
  const layer: EffectLayer | undefined = typeof layerOrKind === 'string' ? { kind: layerOrKind } : layerOrKind;
  const effect = layer?.kind;
  if (!layer || !effect || effect === 'none' || !Number.isFinite(t) || w <= 0 || h <= 0) return;
  const amount = Math.max(0.1, layer.amount ?? 1);
  const spd = Math.max(0.25, layer.speed ?? 1);
  const big = Math.max(0.3, layer.size ?? 1);
  const T = duration > 0 ? duration : 8;
  const r = rng(seed);
  const unit = (Math.min(w, h) / 1000) * big;
  const N = (base: number) => Math.max(1, Math.round(base * amount));
  /** Whole number of passes per loop, scaled by speed. */
  const L = (base: number) => Math.max(1, Math.round(base * spd));
  /** Phase of a periodic term with k whole cycles per loop. */
  const cyc = (k: number) => (TAU * k * t) / T;
  const tint = layer.color && hexRgb(layer.color) ? layer.color : null;
  const PALETTE = tint ? [tint, shade(tint, 0.3), shade(tint, -0.2), shade(tint, 0.55)] : FESTIVE;
  const stamp = new Stamp(ctx);
  ctx.save();
  switch (effect) {
    case 'confetti':
      confetti();
      break;
    case 'snow':
      snow();
      break;
    case 'hearts':
    case 'balloons':
    case 'bubbles':
    case 'lanterns':
      risers();
      break;
    case 'sparkles':
      sparkles();
      break;
    case 'petals':
      petals();
      break;
    case 'fireworks':
      fireworks();
      break;
    case 'bokeh':
      bokeh();
      break;
    case 'glitter':
      glitter();
      break;
    case 'streamers':
      streamers();
      break;
    case 'aurora':
      aurora();
      break;
    case 'shine':
      shineSweep();
      break;
  }
  stamp.reset();
  ctx.restore();

  /* ---------------------------------------------------------------- */

  /**
   * Paper and foil confetti. Each piece tumbles about two axes; how much of
   * its face points at the light sets its brightness, and it falls slower
   * while it lies flat (air drag), faster when it is edge-on.
   */
  function confetti() {
    const n = N(120);
    const pad = 60 * unit;
    const span = h + pad * 2;
    type P = { z: number; draw: () => void };
    const list: P[] = [];
    for (let i = 0; i < n; i++) {
      const z = r();
      const x0 = r() * w;
      const y0 = r() * span;
      const laps = L(1 + Math.floor(z * 2.6));
      const kind = r();
      const shape = kind < 0.46 ? 0 : kind < 0.66 ? 1 : kind < 0.8 ? 2 : 3; // rect, square, disc, curl
      const metal = r() < 0.2;
      const col = PALETTE[Math.floor(r() * PALETTE.length)];
      const sz = (8 + r() * 9) * unit * (0.5 + z * 0.95);
      const sway = (14 + r() * 26) * unit * (0.5 + z);
      const m1 = 1 + Math.floor(r() * 2), m2 = 3 + Math.floor(r() * 3);
      const p1 = r() * TAU, p2 = r() * TAU;
      const rot0 = r() * TAU, kr = (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2));
      const kf = L(3 + Math.floor(r() * 4)), kf2 = 1 + Math.floor(r() * 2);
      const pf = r() * TAU, pf2 = r() * TAU;
      list.push({
        z,
        draw: () => {
          const flip = cyc(kf) + pf;
          const fy = Math.cos(flip);
          const fx = 0.45 + 0.55 * Math.abs(Math.cos(cyc(kf2) + pf2));
          // Drag: flat pieces hang, edge-on pieces drop. Periodic, so the loop holds.
          const drift = Math.sin(flip * 2) * sz * 0.9;
          const y = wrap(y0 + (span * laps * t) / T, span) - pad + drift;
          const x = x0 + sway * Math.sin(cyc(m1) + p1) + sway * 0.3 * Math.sin(cyc(m2) + p2);
          const rot = rot0 + cyc(kr) + 0.4 * Math.sin(cyc(m1) + p1 + 1);
          const facing = Math.abs(fy) * fx;
          const blur = dof(z);
          const alpha = 0.55 + 0.45 * Math.min(1, z * 1.6);
          if (blur > 0) {
            const S = 64;
            const im = sprite(`cf${shape}|${col}`, S, blur, (c, s) => {
              c.fillStyle = col;
              c.translate(s / 2, s / 2);
              shapePath(c, shape, s * 0.42);
            });
            if (!im) return;
            ctx.globalAlpha = alpha * (0.55 + 0.45 * facing);
            stamp.img(im, x, y, (sz * 64) / (0.42 * 64) / 1, rot, fx, Math.max(0.08, Math.abs(fy)));
            return;
          }
          const light = (facing - 0.55) * (metal ? 1.3 : 0.75) - (fy < 0 ? 0.12 : 0);
          stamp.at(x, y, rot, fx, Math.max(0.06, Math.abs(fy)));
          ctx.globalAlpha = alpha;
          ctx.fillStyle = shade(col, light);
          shapePath(ctx, shape, sz);
          if (metal && facing > 0.82) {
            // Specular flash as the foil faces the light.
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = ((facing - 0.82) / 0.18) * 0.85;
            ctx.fillStyle = '#ffffff';
            shapePath(ctx, shape, sz);
            ctx.globalCompositeOperation = 'source-over';
          }
        },
      });
    }
    list.sort((a, b) => a.z - b.z).forEach((p) => p.draw());
  }

  /** Paths centred on 0,0 at size s. Fills, or strokes the curl. */
  function shapePath(c: Ctx, shape: number, s: number) {
    if (shape === 0) c.fillRect(-s / 2, -s / 4.4, s, s / 2.2);
    else if (shape === 1) c.fillRect(-s / 2.6, -s / 2.6, s / 1.3, s / 1.3);
    else if (shape === 2) {
      c.beginPath();
      c.arc(0, 0, s / 2.6, 0, TAU);
      c.fill();
    } else {
      c.strokeStyle = c.fillStyle;
      c.lineWidth = s * 0.22;
      c.lineCap = 'butt';
      c.beginPath();
      c.moveTo(-s * 0.8, 0);
      c.bezierCurveTo(-s * 0.3, -s * 0.55, s * 0.3, s * 0.55, s * 0.8, 0);
      c.stroke();
    }
  }

  /** Three depth layers: faint far dust, crisp mid flakes, big soft near flakes. */
  function snow() {
    const n = N(170);
    const col = tint ?? '#ffffff';
    const pad = 40 * unit;
    type P = { z: number; draw: () => void };
    const list: P[] = [];
    for (let i = 0; i < n; i++) {
      const z = r();
      const x0 = r() * w;
      const near = z > 0.9;
      const sz = (near ? 26 + r() * 22 : 3 + r() * 6 + z * 9) * unit;
      const span = h + pad * 2 + sz * 2;
      const y0 = r() * span;
      const laps = L(z > 0.62 ? 2 : 1);
      const A = (8 + 34 * z) * unit;
      const p1 = r() * TAU, p2 = r() * TAU, k2 = 2 + Math.floor(r() * 3);
      const crystal = !near && z > 0.45 && r() < 0.18;
      const spin = (r() < 0.5 ? -1 : 1) * Math.max(1, Math.round(r() * 2));
      const rot0 = r() * TAU;
      list.push({
        z,
        draw: () => {
          const yy = wrap(y0 + (span * laps * t) / T, span);
          const y = yy - pad - sz;
          // Gentle drift to one side as flakes fall, plus two sway harmonics.
          const x = x0 + (yy / span) * w * 0.07 + A * Math.sin(cyc(1) + p1) + A * 0.35 * Math.sin(cyc(k2) + p2);
          const blur = near ? 2 : dof(z);
          ctx.globalAlpha = near ? 0.55 : 0.35 + 0.65 * Math.min(1, z * 1.4);
          if (crystal) {
            const im = sprite('crystal', 128, blur, paintCrystal);
            if (im) stamp.img(im, x, y, (sz * 2.4) / 0.6, rot0 + cyc(spin) * 0.25);
            return;
          }
          const im = sprite(`snow|${col}`, 64, blur, col === '#ffffff' ? paintSnow : paintDot(col));
          if (im) stamp.img(im, x, y, (sz / 0.3) * 0.5);
        },
      });
    }
    list.sort((a, b) => a.z - b.z).forEach((p) => p.draw());
  }

  /** Things that rise: glossy hearts, latex balloons, soap bubbles, sky lanterns. */
  function risers() {
    const isH = effect === 'hearts', isB = effect === 'balloons', isBub = effect === 'bubbles';
    const n = N(isH ? 24 : isBub ? 28 : isB ? 12 : 14);
    const HEARTS = tint ? [tint, shade(tint, 0.2), shade(tint, -0.15)] : ['#ff3d64', '#ff7096', '#e3284f', '#ff95b0', '#ff5a7a'];
    const BALL = tint ? [tint, shade(tint, 0.2), shade(tint, -0.15)] : ['#ff4d6d', '#ffc53d', '#3fb8f0', '#8a6bff', '#2ec27e', '#ff8a3d'];
    const LANT = tint ? [tint, shade(tint, 0.15)] : ['#ff7a2f', '#ffa53d', '#ff5f2e', '#ffbb55'];
    type P = { z: number; draw: () => void };
    const list: P[] = [];
    for (let i = 0; i < n; i++) {
      const z = 0.08 + r() * 0.92;
      const persp = 0.45 + z * 0.85;
      const x0 = r() * w;
      const base = isB ? 120 + r() * 40 : isBub ? 50 + r() * 60 : isH ? 40 + r() * 34 : 90 + r() * 40;
      const sz = base * unit * persp;
      const span = h + sz * 3.2;
      const y0 = r() * span;
      const laps = L(z > 0.7 && !isB ? 2 : 1);
      const A = (12 + r() * 22) * unit * persp;
      const p1 = r() * TAU, p2 = r() * TAU;
      const yawK = r() < 0.4 ? 1 : 0;
      const beatK = L(4);
      const col = isH ? HEARTS[i % HEARTS.length] : isB ? BALL[i % BALL.length] : isBub ? '' : LANT[i % LANT.length];
      const turn = r() < 0.5 ? -1 : 1;
      const fk = 5 + Math.floor(r() * 4), fk2 = 11 + Math.floor(r() * 5);
      list.push({
        z,
        draw: () => {
          const y = h + sz * 1.6 - wrap(y0 + (span * laps * t) / T, span);
          const s1 = Math.sin(cyc(1) + p1);
          const x = x0 + A * s1 + A * 0.3 * Math.sin(cyc(3) + p2);
          const blur = dof(z);
          const alpha = 0.5 + 0.5 * Math.min(1, z * 1.3);
          if (isH) {
            const yaw = yawK ? Math.cos(cyc(1) + p2) : 1;
            const beat = 1 + 0.07 * Math.pow(Math.max(0, Math.sin(cyc(beatK) + p1)), 6);
            const im = sprite(`heart|${col}`, 192, blur, paintHeart(col));
            if (!im) return;
            ctx.globalAlpha = alpha * (0.75 + 0.25 * Math.abs(yaw));
            stamp.img(im, x, y, (sz / 0.6) * beat, 0.22 * Math.sin(cyc(1) + p1 + 0.8), Math.max(0.1, Math.abs(yaw)), 1);
          } else if (isB) {
            // The balloon leans into its sway a beat later, like a real one on a string.
            const tilt = 0.14 * Math.sin(cyc(1) + p1 - 0.7);
            const S = 256;
            const im = sprite(`balloon|${col}`, S, blur, paintBalloon(col));
            if (!im) return;
            const scale = sz / (S * 0.48);
            const knotY = S * (0.42 + 0.29 + 0.03) - S / 2;
            const kx = x - Math.sin(tilt) * knotY * scale, ky = y + Math.cos(tilt) * knotY * scale;
            ctx.globalAlpha = alpha * 0.8;
            stamp.reset();
            ctx.strokeStyle = 'rgba(70,70,80,0.5)';
            ctx.lineWidth = Math.max(0.6, 1.4 * unit * persp);
            ctx.beginPath();
            ctx.moveTo(kx, ky);
            const L1 = sz * 1.5;
            ctx.bezierCurveTo(
              kx + Math.sin(cyc(2) + p2) * sz * 0.18, ky + L1 * 0.35,
              kx - Math.sin(cyc(2) + p2 + 1.2) * sz * 0.2, ky + L1 * 0.7,
              kx + Math.sin(cyc(1) + p1 + 2) * sz * 0.12, ky + L1,
            );
            ctx.stroke();
            ctx.globalAlpha = alpha;
            stamp.img(im, x, y, S * scale, tilt);
          } else if (isBub) {
            const wob = 0.045 * Math.sin(cyc(3) + p2);
            const im = sprite(`bubble|${tint ?? ''}`, 192, blur, paintBubble(tint));
            if (!im) return;
            ctx.globalAlpha = 0.45 + 0.5 * Math.min(1, z * 1.3);
            stamp.img(im, x, y, sz / 0.6, p1 + cyc(turn), 1 + wob, 1 - wob);
          } else {
            const flick = 0.82 + 0.1 * Math.sin(cyc(fk) + p1) + 0.08 * Math.sin(cyc(fk2) + p2);
            const halo = sprite(`dot|${shade(col, 0.3)}`, 64, 0, paintDot(shade(col, 0.3)));
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.28 * flick * alpha;
            if (halo) stamp.img(halo, x, y + sz * 0.15, sz * 3.4);
            ctx.globalCompositeOperation = 'source-over';
            const im = sprite(`lantern|${col}`, 192, blur, paintLantern(col));
            if (!im) return;
            ctx.globalAlpha = alpha * (0.9 + 0.1 * flick);
            stamp.img(im, x, y, sz / 0.46, 0.06 * Math.sin(cyc(1) + p1 - 0.6));
          }
        },
      });
    }
    list.sort((a, b) => a.z - b.z).forEach((p) => p.draw());
  }

  /** Lens glints that bloom and fade, over a slow rise of glowing dust. */
  function sparkles() {
    const col = tint ?? '#fff1b0';
    ctx.globalCompositeOperation = 'lighter';
    const dust = sprite(`dot|${col}`, 64, 0, paintDot(col));
    const nd = N(60);
    for (let i = 0; i < nd; i++) {
      const z = r();
      const x0 = r() * w, y0 = r() * (h + 40), laps = L(1), p = r() * TAU, k = 2 + Math.floor(r() * 3);
      const y = h + 20 - wrap(y0 + ((h + 40) * laps * t) / T, h + 40);
      const x = x0 + Math.sin(cyc(1) + p) * 18 * unit;
      ctx.globalAlpha = (0.2 + 0.5 * z) * (0.6 + 0.4 * Math.sin(cyc(k) + p));
      if (dust) stamp.img(dust, x, y, (4 + 10 * z) * unit);
    }
    const n = N(40);
    const gl = sprite(`glint|${col}`, 192, 0, paintGlint(col));
    if (!gl) return;
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h;
      const k = L(1 + Math.floor(r() * 3));
      const p = r() * TAU;
      const sz = (60 + r() * 90) * unit;
      const rot0 = r() * 0.6 - 0.3;
      const a = Math.pow(Math.max(0, Math.sin(cyc(k) + p)), 3);
      if (a < 0.02) continue;
      ctx.globalAlpha = a;
      stamp.img(gl, x, y, sz * (0.35 + 0.65 * Math.sqrt(a)), rot0 + 0.25 * Math.sin(cyc(1) + p));
    }
  }

  /** Sakura petals: notched, pale at the base, tumbling and fluttering. */
  function petals() {
    const n = N(38);
    const COLS = tint ? [tint, shade(tint, 0.25), shade(tint, -0.1)] : ['#ffb3c7', '#ffc8d6', '#ff9fb8', '#ffd3df'];
    const pad = 50 * unit;
    type P = { z: number; draw: () => void };
    const list: P[] = [];
    for (let i = 0; i < n; i++) {
      const z = r();
      const sz = (22 + r() * 14) * unit * (0.5 + z * 0.95);
      const span = h + pad * 2;
      const x0 = r() * w, y0 = r() * span;
      const laps = L(1 + (z > 0.6 ? 1 : 0));
      const A = (20 + r() * 40) * unit * (0.5 + z);
      const p1 = r() * TAU, p2 = r() * TAU, p3 = r() * TAU;
      const k1 = 1 + Math.floor(r() * 2), kf = L(2 + Math.floor(r() * 3)), ks = (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2));
      const col = COLS[i % COLS.length];
      const rot0 = r() * TAU;
      list.push({
        z,
        draw: () => {
          const flip = Math.cos(cyc(kf) + p3);
          const roll = 0.55 + 0.45 * Math.cos(cyc(k1 + 1) + p2);
          const y = wrap(y0 + (span * laps * t) / T, span) - pad + Math.sin(cyc(kf) * 2 + p3) * sz * 0.6;
          const x = x0 + A * Math.sin(cyc(k1) + p1) + A * 0.35 * Math.sin(cyc(3) + p2);
          const facing = Math.abs(flip) * roll;
          const lvl = facing > 0.75 ? 0.12 : facing > 0.45 ? 0 : facing > 0.2 ? -0.12 : -0.24;
          const im = sprite(`petal|${col}|${lvl}`, 96, dof(z), paintPetal(col, lvl));
          if (!im) return;
          ctx.globalAlpha = 0.6 + 0.4 * Math.min(1, z * 1.5);
          stamp.img(im, x, y, sz / 0.6, rot0 + cyc(ks) * 0.5 + 0.5 * Math.sin(cyc(k1) + p1), Math.max(0.12, Math.abs(flip)), roll);
        },
      });
    }
    list.sort((a, b) => a.z - b.z).forEach((p) => p.draw());
  }

  /**
   * Shells launch, decelerate, and burst into stars that fly out on a sphere,
   * slow under air drag, fall under gravity, cool from white to red, and
   * crackle before they die. Some shells are gold willows.
   */
  function fireworks() {
    const shells = N(5);
    const R = Math.min(w, h) * 0.3 * big;
    const g = h * 0.16;
    const launch = 0.75;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const head = sprite('dot|#ffffff', 64, 0, paintDot('#ffffff'));
    for (let b = 0; b < shells; b++) {
      const sr = rng(seed * 131 + b * 977 + 7);
      const start = (T / shells) * b + sr() * Math.min(0.5, T / shells / 3);
      const type = sr() < 0.25 ? 'willow' : sr() < 0.35 ? 'ring' : 'peony';
      const life = type === 'willow' ? 3.2 : 2.3;
      const cx = w * (0.18 + sr() * 0.64);
      const cy = h * (0.14 + sr() * 0.32);
      const col = type === 'willow' && !tint ? '#ffcf6a' : PALETTE[Math.floor(sr() * PALETTE.length)];
      const col2 = PALETTE[Math.floor(sr() * PALETTE.length)];
      const stars = Math.round((type === 'ring' ? 46 : 74) * Math.min(1.6, Math.sqrt(amount)));
      const tiltA = sr() * TAU, tiltB = 0.5 + sr() * 0.9;
      const local = wrap(t - start, T);
      if (local > launch + life) continue;
      if (local < launch) {
        // Rising shell: decelerating head with a sparking trail.
        const p = local / launch;
        const yAt = (q: number) => h + 10 - (h + 10 - cy) * (1 - (1 - q) * (1 - q));
        for (let k = 0; k < 10; k++) {
          const q = Math.max(0, p - k * 0.018);
          const wob = Math.sin(q * 40 + b) * 1.5 * unit;
          ctx.globalAlpha = (1 - k / 10) * 0.7;
          if (head) stamp.img(head, cx + wob, yAt(q), (k === 0 ? 16 : 8 - k * 0.5) * unit);
        }
        continue;
      }
      const tau = local - launch;
      const kd = type === 'willow' ? 1.6 : 2.4;
      const gg = type === 'willow' ? g * 1.6 : g;
      const D = (s: number) => (1 - Math.exp(-kd * s)) / kd;
      const fall = (s: number) => (gg * (s - D(s))) / kd;
      // Burst flash lights up the sky for a moment.
      if (tau < 0.3) {
        stamp.reset();
        const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.1);
        fg.addColorStop(0, rgba(shade(col, 0.6), 0.45 * (1 - tau / 0.3)));
        fg.addColorStop(1, rgba(col, 0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = fg;
        ctx.fillRect(cx - R * 1.1, cy - R * 1.1, R * 2.2, R * 2.2);
      }
      const age = tau / life;
      const trail = type === 'willow' ? 0.32 : 0.12;
      const cosB = Math.cos(tiltB), sinB = Math.sin(tiltB), cosA = Math.cos(tiltA), sinA = Math.sin(tiltA);
      stamp.reset();
      for (let k = 0; k < stars; k++) {
        let dx: number, dy: number, dz: number;
        if (type === 'ring') {
          const a = (k / stars) * TAU;
          const rx = Math.cos(a), ry = Math.sin(a);
          // Ring tilted in 3D so it reads as an ellipse.
          dx = rx * cosA - ry * cosB * sinA;
          dy = rx * sinA + ry * cosB * cosA;
          dz = ry * sinB;
        } else {
          const u = 2 * hash01(k + 1, b * 13 + seed) - 1;
          const th = TAU * hash01(k + 7, b * 17 + seed);
          const sq = Math.sqrt(1 - u * u);
          dx = sq * Math.cos(th);
          dy = sq * Math.sin(th);
          dz = u;
        }
        const v = R * kd * (0.86 + 0.14 * hash01(k, b + 99));
        const s0 = Math.max(0, tau - trail), s1 = tau;
        const x1 = cx + dx * v * D(s1), y1 = cy + dy * v * D(s1) + fall(s1);
        const x0 = cx + dx * v * D(s0), y0 = cy + dy * v * D(s0) + fall(s0);
        const facing = 0.55 + 0.45 * ((dz + 1) / 2);
        let a = Math.pow(1 - age, 1.4) * facing;
        if (age > 0.6) a *= hash01(k * 3 + b, Math.floor(tau * 26)) > 0.45 ? 1 : 0.2; // crackle
        if (a < 0.02) continue;
        // Colour cools: white-hot, then the shell colour, then ember red.
        const c =
          age < 0.07 ? '#ffffff' : type === 'willow' ? (age < 0.5 ? col : '#ff9a3c') : age < 0.62 ? (k % 3 === 0 ? col2 : col) : shade(col, -0.25);
        ctx.globalAlpha = a;
        ctx.strokeStyle = c;
        ctx.lineWidth = (type === 'willow' ? 1.6 : 2.4) * unit * (0.7 + 0.5 * facing) * (1 - age * 0.4);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        if (head && age < 0.75) {
          ctx.globalAlpha = a * 0.9;
          ctx.drawImage(head, x1 - 6 * unit, y1 - 6 * unit, 12 * unit, 12 * unit);
        }
      }
    }
  }

  /** Out-of-focus lights: aperture-shaped discs with bright rims, drifting and breathing. */
  function bokeh() {
    const n = N(26);
    ctx.globalCompositeOperation = 'lighter';
    type P = { z: number; draw: () => void };
    const list: P[] = [];
    for (let i = 0; i < n; i++) {
      const z = r();
      const cx0 = r() * w, cy0 = r() * h;
      const rad = (34 + r() * 60 + z * 90) * unit;
      const k = 1, ph = r() * TAU, kb = L(1 + Math.floor(r() * 2));
      const col = PALETTE[i % PALETTE.length];
      const hex = i % 3 !== 0;
      const drift = (22 + z * 40) * unit;
      list.push({
        z,
        draw: () => {
          const x = cx0 + Math.sin(cyc(k) + ph) * drift;
          const y = cy0 + Math.cos(cyc(k) + ph) * drift * 0.7 - Math.sin(cyc(2) + ph) * drift * 0.25;
          const breath = 0.7 + 0.3 * Math.sin(cyc(kb) + ph * 2);
          const im = sprite(`bokeh|${col}|${hex ? 1 : 0}`, 128, z > 0.75 ? 2 : 1, paintBokeh(col, hex));
          if (!im) return;
          ctx.globalAlpha = (0.22 + 0.4 * (1 - z * 0.5)) * breath;
          stamp.img(im, x, y, (rad * 2) / 0.6, 0);
        },
      });
    }
    list.sort((a, b) => a.z - b.z).forEach((p) => p.draw());
  }

  /** Metallic flakes tumbling down; each flashes a star glint when it faces the light. */
  function glitter() {
    const n = N(170);
    const GOLD = tint ? PALETTE : ['#e8b84a', '#f5d27a', '#c9952e', '#fff0c2'];
    const gl = sprite(`glint|${tint ?? '#fff3c4'}`, 128, 0, paintGlint(tint ?? '#fff3c4'));
    const pad = 30 * unit;
    for (let i = 0; i < n; i++) {
      const z = r();
      const span = h + pad * 2;
      const x0 = r() * w, y0 = r() * span;
      const laps = L(1 + Math.floor(z * 2));
      const sz = (3.5 + r() * 6) * unit * (0.6 + z * 0.8);
      const kf = L(2 + Math.floor(r() * 4)), pf = r() * TAU, kr = 1 + Math.floor(r() * 2), rot0 = r() * TAU;
      const p1 = r() * TAU;
      const col = GOLD[i % GOLD.length];
      const y = wrap(y0 + (span * laps * t) / T, span) - pad;
      const x = x0 + Math.sin(cyc(1) + p1) * 12 * unit;
      const fy = Math.cos(cyc(kf) + pf);
      const lum = Math.abs(fy);
      stamp.at(x, y, rot0 + cyc(kr), 1, Math.max(0.1, lum));
      ctx.globalAlpha = 0.55 + 0.45 * z;
      ctx.fillStyle = shade(col, (lum - 0.55) * 1.2);
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.7, 0);
      ctx.lineTo(0, sz);
      ctx.lineTo(-sz * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      if (gl && lum > 0.95) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (lum - 0.95) / 0.05;
        stamp.img(gl, x, y, sz * 9, rot0 * 0.1);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }

  /** Paper ribbons that twist as they fall: the width follows the twist and each side shades on its own. */
  function streamers() {
    const n = N(14);
    type P = { z: number; draw: () => void };
    const list: P[] = [];
    for (let i = 0; i < n; i++) {
      const z = r();
      const persp = 0.5 + z * 0.8;
      const len = (170 + r() * 150) * unit * persp;
      const span = h + len * 2;
      const x0 = r() * w, y0 = r() * span;
      const laps = L(1);
      const col = PALETTE[i % PALETTE.length];
      const amp = (16 + r() * 16) * unit * persp;
      const freq = 2.2 + r() * 1.8;
      const twists = 1.5 + r() * 1.5;
      const width = (9 + r() * 5) * unit * persp;
      const kp = L(2), kt = (r() < 0.5 ? -1 : 1) * L(2);
      const p0 = r() * TAU, pt = r() * TAU;
      list.push({
        z,
        draw: () => {
          const yTop = wrap(y0 + (span * laps * t) / T, span) - len;
          const ph = cyc(kp) + p0;
          const segs = 30;
          const pts: [number, number, number][] = [];
          for (let k = 0; k <= segs; k++) {
            const f = k / segs;
            const x = x0 + Math.sin(f * freq * Math.PI + ph) * amp * (0.4 + f) + f * 18 * unit;
            const y = yTop + f * len;
            const tw = Math.cos(f * twists * TAU + cyc(kt) + pt);
            pts.push([x, y, tw]);
          }
          ctx.globalAlpha = 0.7 + 0.3 * Math.min(1, z * 1.5);
          for (let k = 0; k < segs; k++) {
            const [ax, ay, at] = pts[k];
            const [bx, by, bt] = pts[k + 1];
            const dx = bx - ax, dy = by - ay;
            const dl = Math.hypot(dx, dy) || 1;
            const nx = -dy / dl, ny = dx / dl;
            const wa = (width * Math.max(0.08, Math.abs(at))) / 2, wb = (width * Math.max(0.08, Math.abs(bt))) / 2;
            const mid = (at + bt) / 2;
            const lightK = (Math.abs(mid) - 0.6) * 0.7 + (mid < 0 ? -0.16 : 0.04);
            ctx.fillStyle = shade(col, lightK);
            ctx.beginPath();
            ctx.moveTo(ax + nx * wa, ay + ny * wa);
            ctx.lineTo(bx + nx * wb, by + ny * wb + 0.4);
            ctx.lineTo(bx - nx * wb, by - ny * wb + 0.4);
            ctx.lineTo(ax - nx * wa, ay - ny * wa);
            ctx.closePath();
            ctx.fill();
          }
        },
      });
    }
    list.sort((a, b) => a.z - b.z).forEach((p) => p.draw());
  }

  /**
   * Aurora curtains: hundreds of thin vertical rays standing on a rippling
   * baseline, bright at the foot and fading upwards into a second hue.
   */
  function aurora() {
    const bands = Math.max(1, Math.min(4, Math.round(2 * amount)));
    const PAIRS: [string, string][] = tint
      ? [[tint, shade(tint, 0.5)], [shade(tint, 0.25), shade(tint, -0.2)], [shade(tint, -0.1), shade(tint, 0.6)], [tint, shade(tint, 0.3)]]
      : [['#3dffb0', '#8a5cff'], ['#47d7ff', '#ff5ad1'], ['#8dff6a', '#4f7bff'], ['#3dffb0', '#ff7ad9']];
    ctx.globalCompositeOperation = 'lighter';
    const rays = 110;
    for (let b = 0; b < bands; b++) {
      const [c0, c1] = PAIRS[b % PAIRS.length];
      const im = sprite(`ray|${c0}|${c1}`, 128, 0, paintRay(c0, c1));
      if (!im) continue;
      const ph1 = r() * TAU, ph2 = r() * TAU, ph3 = r() * TAU;
      const f1 = 1 + r() * 1.2, f2 = 2.5 + r() * 2;
      const base = h * (0.24 + b * 0.09);
      const A1 = h * 0.07, A2 = h * 0.025;
      const H = h * (0.3 + 0.08 * b) * big;
      const rw = (w / rays) * 3.2;
      for (let j = 0; j < rays; j++) {
        const u = j / (rays - 1);
        const x = u * w;
        const yb = base + A1 * Math.sin(u * TAU * f1 + cyc(1) + ph1) + A2 * Math.sin(u * TAU * f2 - cyc(2) + ph2);
        const fold = 0.5 + 0.5 * Math.sin(u * TAU * 3.1 + cyc(1) * -1 + ph3);
        const streak = 0.55 + 0.45 * Math.sin(j * 1.7 + cyc(3) + ph2);
        const hh = H * (0.6 + 0.4 * fold);
        const edge = Math.min(1, u * 6, (1 - u) * 6);
        ctx.globalAlpha = 0.16 * fold * streak * edge + 0.03;
        stamp.at(x, yb - hh / 2, 0, rw / 128, hh / 128);
        ctx.drawImage(im, -64, -64, 128, 128);
      }
    }
  }

  /** Foil catching light: a wide soft band with a narrow bright core. */
  function shineSweep() {
    const passes = L(2);
    const c = ((t * passes) / T) % 1;
    if (c >= 0.42) return;
    stamp.reset();
    const pos = c / 0.42;
    const span = w + h;
    const x = -h + span * pos;
    const wide = ctx.createLinearGradient(x - h * 0.2, 0, x + h * 0.8, h);
    wide.addColorStop(0, 'rgba(255,255,255,0)');
    wide.addColorStop(0.5, `rgba(255,255,255,${Math.min(0.45, 0.22 * amount).toFixed(3)})`);
    wide.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = wide;
    ctx.fillRect(0, 0, w, h);
    const core = ctx.createLinearGradient(x + h * 0.22, 0, x + h * 0.38, h);
    core.addColorStop(0, 'rgba(255,255,255,0)');
    core.addColorStop(0.5, `rgba(255,252,240,${Math.min(0.5, 0.24 * amount).toFixed(3)})`);
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6 * clamp01(Math.sin(pos * Math.PI) * 1.4);
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, w, h);
  }
}
