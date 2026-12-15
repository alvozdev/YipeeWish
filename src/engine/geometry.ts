/**
 * Pure, environment-free geometry shared by the canvas renderer and the
 * static HTML/SVG preview. Everything here is deterministic (seeded), so a
 * template looks identical in the SEO preview, the editor and the export.
 */
import type { Fill, Frame, Pattern, ShapeKind } from './types';

/** Mulberry32 PRNG. */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* ------------------------------------------------------------------ */
/* Unit shape paths. Coordinates are in a 0..100 box; scale to w × h.  */
/* ------------------------------------------------------------------ */

export const HEART_PATH =
  'M50 92 C22 72 4 56 4 34 C4 18 16 6 30 6 C40 6 46 12 50 19 C54 12 60 6 70 6 C84 6 96 18 96 34 C96 56 78 72 50 92 Z';

export function starPath(points = 5, inner = 0.45): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 50 : 50 * inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

export function burstPath(points = 16): string {
  return starPath(points, 0.78);
}

export function blobPath(seed = 1): string {
  const r = rng(seed);
  const n = 8;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n;
    const rad = 36 + r() * 14;
    pts.push([50 + rad * Math.cos(a), 50 + rad * Math.sin(a)]);
  }
  // Catmull-Rom → cubic Bézier closed curve.
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + ' Z';
}

export const ARCH_PATH = 'M0 100 L0 50 A50 50 0 0 1 100 50 L100 100 Z';
export const RIBBON_PATH = 'M0 20 L100 20 L90 50 L100 80 L0 80 L10 50 Z';

/** Returns an SVG path in the 0..100 box, or null for rect/circle/line (drawn natively). */
export function shapePath(shape: ShapeKind, seed = 1): string | null {
  switch (shape) {
    case 'heart':
      return HEART_PATH;
    case 'star':
      return starPath(5, 0.45);
    case 'burst':
      return burstPath(16);
    case 'blob':
      return blobPath(seed);
    case 'arch':
      return ARCH_PATH;
    case 'ribbon':
      return RIBBON_PATH;
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Patterns → list of marks                                            */
/* ------------------------------------------------------------------ */

export type Mark =
  | { k: 'circle'; x: number; y: number; r: number; color: string; a: number }
  | { k: 'rect'; x: number; y: number; w: number; h: number; rot: number; color: string; a: number; rr?: number }
  | { k: 'path'; d: string; x: number; y: number; s: number; rot: number; color: string; a: number }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; color: string; a: number; lw: number; dash?: number }
  | { k: 'wave'; y: number; amp: number; len: number; color: string; a: number; lw: number };

const STAR5 = starPath(5, 0.45);
const STAR4 = starPath(4, 0.35);

function snowflakePath(): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const x = 50 + 48 * Math.cos(a);
    const y = 50 + 48 * Math.sin(a);
    d += `M50 50 L${x.toFixed(1)} ${y.toFixed(1)} `;
    const bx = 50 + 30 * Math.cos(a);
    const by = 50 + 30 * Math.sin(a);
    for (const s of [-1, 1]) {
      const b = a + s * 0.6;
      d += `M${bx.toFixed(1)} ${by.toFixed(1)} L${(bx + 14 * Math.cos(b)).toFixed(1)} ${(by + 14 * Math.sin(b)).toFixed(1)} `;
    }
  }
  return d;
}
export const SNOWFLAKE_PATH = snowflakePath();
export const PETAL_PATH = 'M50 0 C80 20 80 70 50 100 C20 70 20 20 50 0 Z';
export const LANTERN_PATH =
  'M40 0 L60 0 L60 8 C82 14 92 34 92 52 C92 72 80 86 62 92 L62 100 L38 100 L38 92 C20 86 8 72 8 52 C8 34 18 14 40 8 Z';

export function patternMarks(p: Pattern, w: number, h: number): Mark[] {
  if (!p || p.kind === 'none') return [];
  const r = rng(p.seed ?? 7);
  const s = p.scale ?? 1;
  const c1 = p.color;
  const c2 = p.color2 ?? p.color;
  const a = p.opacity;
  const marks: Mark[] = [];
  const area = (w * h) / (1000 * 1400);
  const count = (n: number) => Math.round(n * area / (s * s));
  switch (p.kind) {
    case 'dots': {
      const step = 70 * s;
      for (let y = step / 2, row = 0; y < h; y += step, row++)
        for (let x = (row % 2 ? step : step / 2); x < w; x += step)
          marks.push({ k: 'circle', x, y, r: 7 * s, color: c1, a });
      break;
    }
    case 'grid': {
      const step = 80 * s;
      for (let x = step; x < w; x += step) marks.push({ k: 'line', x1: x, y1: 0, x2: x, y2: h, color: c1, a, lw: 2 });
      for (let y = step; y < h; y += step) marks.push({ k: 'line', x1: 0, y1: y, x2: w, y2: y, color: c1, a, lw: 2 });
      break;
    }
    case 'stripes': {
      const step = 90 * s;
      for (let x = -h; x < w + h; x += step)
        marks.push({ k: 'line', x1: x, y1: 0, x2: x + h, y2: h, color: c1, a, lw: 26 * s });
      break;
    }
    case 'waves': {
      const step = 110 * s;
      for (let y = step / 2; y < h + step; y += step)
        marks.push({ k: 'wave', y, amp: 14 * s, len: 160 * s, color: c1, a, lw: 6 * s });
      break;
    }
    case 'confetti':
    case 'sprinkles': {
      const n = count(p.kind === 'confetti' ? 90 : 140);
      for (let i = 0; i < n; i++) {
        const color = r() < 0.5 ? c1 : c2;
        const x = r() * w;
        const y = r() * h;
        if (p.kind === 'sprinkles') {
          marks.push({ k: 'rect', x, y, w: 22 * s, h: 7 * s, rot: r() * 360, color, a, rr: 3.5 * s });
        } else if (r() < 0.35) {
          marks.push({ k: 'circle', x, y, r: (5 + r() * 6) * s, color, a });
        } else {
          marks.push({ k: 'rect', x, y, w: (12 + r() * 12) * s, h: (7 + r() * 6) * s, rot: r() * 360, color, a });
        }
      }
      break;
    }
    case 'hearts':
    case 'stars':
    case 'petals':
    case 'snowflakes':
    case 'lanterns': {
      const n = count(p.kind === 'lanterns' ? 14 : 38);
      const path =
        p.kind === 'hearts'
          ? HEART_PATH
          : p.kind === 'stars'
            ? (r() < 0.5 ? STAR5 : STAR4)
            : p.kind === 'petals'
              ? PETAL_PATH
              : p.kind === 'lanterns'
                ? LANTERN_PATH
                : SNOWFLAKE_PATH;
      for (let i = 0; i < n; i++) {
        const sz = (p.kind === 'lanterns' ? 60 + r() * 50 : 18 + r() * 26) * s;
        marks.push({
          k: 'path',
          d: p.kind === 'stars' ? (r() < 0.5 ? STAR5 : STAR4) : path,
          x: r() * w,
          y: r() * h,
          s: sz / 100,
          rot: p.kind === 'lanterns' ? (r() - 0.5) * 16 : r() * 360,
          color: r() < 0.5 ? c1 : c2,
          a: a * (0.55 + r() * 0.45),
        });
      }
      break;
    }
    case 'bokeh': {
      const n = count(26);
      for (let i = 0; i < n; i++)
        marks.push({ k: 'circle', x: r() * w, y: r() * h, r: (30 + r() * 90) * s, color: r() < 0.5 ? c1 : c2, a: a * (0.3 + r() * 0.7) });
      break;
    }
  }
  return marks;
}

/** Frame → marks. */
export function frameMarks(f: Frame | undefined, w: number, h: number): Mark[] {
  if (!f || f.kind === 'none') return [];
  const i = f.inset ?? 40;
  const lw = f.width;
  const c = f.color;
  const box = (ins: number, lineW: number, dash?: number): Mark[] => [
    { k: 'line', x1: ins, y1: ins, x2: w - ins, y2: ins, color: c, a: 1, lw: lineW, dash },
    { k: 'line', x1: w - ins, y1: ins, x2: w - ins, y2: h - ins, color: c, a: 1, lw: lineW, dash },
    { k: 'line', x1: w - ins, y1: h - ins, x2: ins, y2: h - ins, color: c, a: 1, lw: lineW, dash },
    { k: 'line', x1: ins, y1: h - ins, x2: ins, y2: ins, color: c, a: 1, lw: lineW, dash },
  ];
  switch (f.kind) {
    case 'inset':
      return box(i, lw);
    case 'double':
      return [...box(i, lw), ...box(i + lw * 3, Math.max(1, lw / 2))];
    case 'dashed':
      return box(i, lw, lw * 4);
    case 'corners': {
      const L = Math.min(w, h) * 0.12;
      const m: Mark[] = [];
      for (const [cx, cy, sx, sy] of [
        [i, i, 1, 1],
        [w - i, i, -1, 1],
        [i, h - i, 1, -1],
        [w - i, h - i, -1, -1],
      ] as const) {
        m.push({ k: 'line', x1: cx, y1: cy, x2: cx + L * sx, y2: cy, color: c, a: 1, lw });
        m.push({ k: 'line', x1: cx, y1: cy, x2: cx, y2: cy + L * sy, color: c, a: 1, lw });
        m.push({ k: 'circle', x: cx + (L / 4) * sx, y: cy + (L / 4) * sy, r: lw * 1.4, color: c, a: 1 });
      }
      return m;
    }
    case 'scallop': {
      const m: Mark[] = [];
      const rr = 22;
      for (let x = rr; x < w; x += rr * 2) {
        m.push({ k: 'circle', x, y: 0, r: rr, color: c, a: 1 });
        m.push({ k: 'circle', x, y: h, r: rr, color: c, a: 1 });
      }
      for (let y = rr; y < h; y += rr * 2) {
        m.push({ k: 'circle', x: 0, y, r: rr, color: c, a: 1 });
        m.push({ k: 'circle', x: w, y, r: rr, color: c, a: 1 });
      }
      return m;
    }
    case 'arch':
      return [{ k: 'path', d: 'M0 100 L0 50 A50 50 0 0 1 100 50 L100 100', x: w / 2 - (w - 2 * i) / 2, y: i, s: (w - 2 * i) / 100, rot: 0, color: c, a: 1 }];
  }
  return [];
}

/* ------------------------------------------------------------------ */
/* Fills                                                               */
/* ------------------------------------------------------------------ */

export function fillToCss(f: Fill): string {
  switch (f.type) {
    case 'solid':
      return f.color;
    case 'linear':
      return `linear-gradient(${f.angle}deg, ${f.stops.map(([o, c]) => `${c} ${Math.round(o * 100)}%`).join(', ')})`;
    case 'radial':
      return `radial-gradient(circle at ${Math.round(f.cx * 100)}% ${Math.round(f.cy * 100)}%, ${f.stops
        .map(([o, c]) => `${c} ${Math.round(o * 100)}%`)
        .join(', ')})`;
  }
}

/** Primary colour of a fill (for swatches and contrast checks). */
export function fillMainColor(f: Fill): string {
  return f.type === 'solid' ? f.color : f.stops[Math.floor(f.stops.length / 2)][1];
}

/** Linear-gradient endpoints matching CSS semantics for an angle on a w × h box. */
export function cssLinearEndpoints(angleDeg: number, w: number, h: number) {
  const a = (angleDeg * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const len = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
  const cx = w / 2;
  const cy = h / 2;
  return { x0: cx - (dx * len) / 2, y0: cy - (dy * len) / 2, x1: cx + (dx * len) / 2, y1: cy + (dy * len) / 2 };
}
