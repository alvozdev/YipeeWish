/**
 * Template library. Templates are generated from hand-designed layouts ×
 * occasion palettes × occasion stickers, so every occasion gets a varied set
 * without shipping image files. Text is a token resolved per language
 * (headline/subline from content/<lang>/occasions/<slug>.json), which makes
 * every template natively localized. See docs/TEMPLATE_AUTHORING.md.
 */
import { OCCASIONS, type Occasion } from './occasions';
import { PALETTE_BY_ID, type Palette } from './palettes';
import { fontForScript, LANG_SCRIPT } from '../engine/fonts';
import { FORMATS, type El, type FormatId, type Scene, type Effect, type EffectLayer, type CameraMove, type PatternKind, type TextEl } from '../engine/types';
import { hashString } from '../engine/geometry';
import STICKER_PACKS from './stickers.json';
import { PREMIUM_STYLES, premiumMotif, premiumScene, type PremiumStyle } from './premium';

export type LayoutId =
  | 'hero' | 'framed' | 'bold' | 'arch' | 'polaroid' | 'blob' | 'minimal' | 'glow' | 'burst' | 'ribbon'
  | 'pop3d' | 'stack' | 'trio' | 'window' | 'ticket' | 'neon' | 'garland' | 'postcard' | 'spotlight' | 'orbit';

export interface Template {
  id: string;
  occasion: string;
  layout: LayoutId;
  palette: string;
  stickers: string[];
  headlineIdx: number;
  sublineIdx: number;
  tags: string[];
  premium?: PremiumStyle;
}

export const LAYOUTS: { id: LayoutId; tags: string[]; prefer?: 'dark' | 'light' }[] = [
  { id: 'hero', tags: ['cute', 'colorful'] },
  { id: 'framed', tags: ['elegant', 'classic'], prefer: 'light' },
  { id: 'bold', tags: ['modern', 'bold'] },
  { id: 'arch', tags: ['elegant', 'modern'] },
  { id: 'polaroid', tags: ['photo', 'personal'], prefer: 'light' },
  { id: 'blob', tags: ['playful', 'cute'] },
  { id: 'minimal', tags: ['minimal', 'classic'], prefer: 'light' },
  { id: 'glow', tags: ['magical', 'night'], prefer: 'dark' },
  { id: 'burst', tags: ['fun', 'bold'] },
  { id: 'ribbon', tags: ['classic', 'festive'] },
  { id: 'pop3d', tags: ['3d', 'fun', 'modern'] },
  { id: 'stack', tags: ['modern', 'bold'] },
  { id: 'trio', tags: ['3d', 'cute', 'fun'] },
  { id: 'window', tags: ['3d', 'elegant', 'modern'] },
  { id: 'ticket', tags: ['invitation', 'classic'], prefer: 'light' },
  { id: 'neon', tags: ['night', 'bold', 'modern'], prefer: 'dark' },
  { id: 'garland', tags: ['festive', 'cute'] },
  { id: 'postcard', tags: ['personal', 'classic'], prefer: 'light' },
  { id: 'spotlight', tags: ['3d', 'elegant', 'magical'] },
  { id: 'orbit', tags: ['3d', 'playful', 'fun'] },
];

/** How many colour variants each layout gets per occasion. */
const VARIANTS = 2;

function pickPalette(o: Occasion, layoutIdx: number, prefer?: 'dark' | 'light'): Palette {
  const list = o.palettes.map((id) => PALETTE_BY_ID.get(id)!).filter(Boolean);
  const rotated = [...list.slice(layoutIdx % list.length), ...list.slice(0, layoutIdx % list.length)];
  if (prefer) {
    const hit = rotated.find((p) => (prefer === 'dark' ? p.dark : !p.dark));
    if (hit) return hit;
  }
  return rotated[0];
}

/** Quiet occasions only get calm layouts (no bursts, stripes or confetti). */
const QUIET = new Set(['sympathy', 'good-night', 'jumma-mubarak', 'blessed-sunday', 'baptism', 'first-communion', 'vesak']);
const QUIET_LAYOUTS = new Set<LayoutId>(['framed', 'minimal', 'arch', 'glow', 'polaroid', 'window', 'postcard', 'spotlight']);

const LEGACY_TEMPLATES: Template[] = OCCASIONS.flatMap((o) =>
  LAYOUTS.filter((l) => !QUIET.has(o.slug) || QUIET_LAYOUTS.has(l.id)).flatMap((l, i) => {
    const out: Template[] = [];
    const seen = new Set<string>();
    for (let v = 0; v < VARIANTS; v++) {
      const p = pickPalette(o, i + v * 3, v === 0 ? l.prefer : undefined);
      if (seen.has(p.id) || (l.prefer === 'dark' && !p.dark)) continue;
      seen.add(p.id);
      const rest = o.stickers.length ? o.stickers : [o.sticker];
      const k = i + v * 2;
      const rot = [o.sticker, ...rest.slice(k % rest.length), ...rest.slice(0, k % rest.length)];
      out.push({
        id: `${o.slug}-${l.id}-${p.id}`,
        occasion: o.slug,
        layout: l.id,
        palette: p.id,
        stickers: rot,
        headlineIdx: i + v * 5,
        sublineIdx: i + v * 7,
        tags: [...l.tags, p.dark ? 'dark' : 'light', o.kind],
      });
    }
    return out;
  }),
);

// Separate additions keep existing templates and their published editor IDs intact.
const PREMIUM_TEMPLATES: Template[] = OCCASIONS.flatMap((o) =>
  PREMIUM_STYLES.map(({ id, layout, palette }, i) => ({
    id: `${o.slug}-premium-${id}`, occasion: o.slug, layout, palette,
    stickers: [o.sticker], headlineIdx: i, sublineIdx: i, premium: id,
    tags: ['premium', id, id === 'nocturne' ? 'dark' : 'light', o.kind],
  })),
);
export const TEMPLATES: Template[] = [...LEGACY_TEMPLATES, ...PREMIUM_TEMPLATES];
export const premiumTemplatesFor = (slug: string) => PREMIUM_TEMPLATES.filter((t) => t.occasion === slug);
export const premiumTitle = (t: Template) => PREMIUM_STYLES.find(({ id }) => id === t.premium)?.title;

export const TEMPLATE_BY_ID = new Map(TEMPLATES.map((t) => [t.id, t]));
export const templatesFor = (occasion: string) => TEMPLATES.filter((t) => t.occasion === occasion);

export interface BuildInput {
  headline: string;
  subline: string;
  lang: string;
  format?: FormatId;
  recipient?: string;
}

const st = (name: string) => `/stickers/${name}.svg`;
const HAS_3D = new Set((STICKER_PACKS.packs.find((p) => p.id === 'fluent-3d')?.items ?? []).map((i) => i.id));
/** 3D version of a sticker where one exists, else the flat one. */
const st3 = (name: string) => (HAS_3D.has(name) ? `/packs/fluent-3d/${name}.webp` : st(name));

// Atelier artwork is drawn for these light stationery layouts only. Festival
// and faith-specific occasions, darker palettes and playful layouts stay intact.
const ATELIER_LAYOUTS = new Set<LayoutId>(['framed', 'minimal', 'window', 'postcard', 'spotlight']);
const ATELIER_MOTIF = new Map([
  ['birthday', 'candle-cake'], ['belated-birthday', 'candle-cake'],
  ['anniversary', 'interlocking-rings'], ['wedding', 'interlocking-rings'], ['engagement', 'interlocking-rings'],
  ['thank-you', 'botanical-bouquet'], ['get-well', 'botanical-bouquet'],
  ['sympathy', 'olive-branch'], ['love', 'stitched-heart'], ['thinking-of-you', 'stitched-heart'],
  ['graduation', 'academic-laurel'], ['new-baby', 'tiny-booties'], ['baby-shower', 'tiny-booties'],
]);

/** Build the full scene for a template in a language and format. */
export function buildScene(t: Template, input: BuildInput): Scene {
  const occ = OCCASIONS.find((o) => o.slug === t.occasion)!;
  const motifPath = t.premium && premiumMotif(t.occasion);
  if (t.premium && motifPath) return premiumScene(t.premium, motifPath, { ...input, occasion: t.occasion }, occ.music,
    t.palette === PREMIUM_STYLES.find((style) => style.id === t.premium)?.palette ? undefined : PALETTE_BY_ID.get(t.palette));
  const pal = PALETTE_BY_ID.get(t.palette)!;
  const { w: W, h: H } = FORMATS[input.format ?? 'card'];
  const s = Math.min(W, H) / 1000;
  const portrait = H / W;
  const script = LANG_SCRIPT[input.lang] ?? 'latin';
  const font = (id: string) => fontForScript(id, script);
  const seed = hashString(t.id);
  const tall = portrait > 1.2;
  const effect: Effect = occ.effect;
  const els: El[] = [];
  const text = (o: Partial<TextEl> & Pick<TextEl, 'id' | 'text' | 'font' | 'size' | 'x' | 'y' | 'w' | 'h' | 'color'>): TextEl => ({
    type: 'text',
    align: 'center',
    weight: 400,
    lineHeight: 1.12,
    ...o,
  });
  const [s0, s1, s2, s3] = t.stickers;
  let patternKind: PatternKind = 'none';
  let frame: Scene['frame'];
  let bg = pal.bg;
  let camera: CameraMove = 'none';
  const quiet = QUIET.has(occ.slug);
  const fx: EffectLayer[] = effect && effect !== 'none' ? [{ kind: effect }] : [];
  const dark = pal.dark;
  const onPanel = dark ? '#2a2233' : pal.ink;

  const headline = input.headline;
  const subline = input.subline;
  const cx = W / 2;

  switch (t.layout) {
    case 'hero': {
      patternKind = 'confetti';
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: cx, y: H * (tall ? 0.33 : 0.34), w: 420 * s, h: 420 * s, anim: { in: 'drop', delay: 0.1, loop: 'float' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('lobster'), size: 120 * s, x: cx, y: H * (tall ? 0.63 : 0.66), w: W * 0.84, h: 260 * s, color: pal.ink, anim: { in: 'pop', delay: 0.5 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), weight: 700, size: 46 * s, x: cx, y: H * (tall ? 0.77 : 0.84), w: W * 0.74, h: 130 * s, color: pal.ink2, anim: { in: 'rise', delay: 1 } }));
      els.push({ type: 'sticker', id: 'd1', src: st(s1), x: W * 0.15, y: H * 0.12, w: 150 * s, h: 150 * s, rot: -12, anim: { in: 'pop', delay: 0.8, loop: 'swing' } });
      els.push({ type: 'sticker', id: 'd2', src: st(s2), x: W * 0.86, y: H * 0.9, w: 150 * s, h: 150 * s, rot: 10, anim: { in: 'pop', delay: 1.1, loop: 'swing' } });
      break;
    }
    case 'framed': {
      frame = { kind: 'double', color: pal.accent, width: 6 * s, inset: 46 * s };
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: cx, y: H * 0.25, w: 260 * s, h: 260 * s, anim: { in: 'fade', delay: 0.1, loop: 'float' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('greatvibes'), size: 150 * s, x: cx, y: H * 0.5, w: W * 0.72, h: 330 * s, color: pal.ink, anim: { in: 'type', delay: 0.4, dur: 1.6 } }));
      els.push({ type: 'shape', id: 'rule', shape: 'line', fill: { type: 'solid', color: pal.accent }, x: cx, y: H * 0.65, w: 220 * s, h: 4 * s, anim: { in: 'zoom', delay: 1.6 } });
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('cormorant'), italic: false, weight: 400, size: 54 * s, x: cx, y: H * 0.74, w: W * 0.7, h: 150 * s, color: pal.ink2, anim: { in: 'fade', delay: 1.9 } }));
      break;
    }
    case 'bold': {
      patternKind = 'dots';
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('bebas'), uppercase: true, size: 210 * s, lineHeight: 0.95, x: cx, y: H * 0.42, w: W * 0.86, h: H * 0.42, color: pal.ink, letterSpacing: 0.02, anim: { in: 'slide', delay: 0.2 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('montserrat'), weight: 700, size: 44 * s, x: cx, y: H * 0.72, w: W * 0.74, h: 130 * s, color: pal.ink2, anim: { in: 'rise', delay: 0.8 } }));
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: W * 0.78, y: H * 0.86, w: 240 * s, h: 240 * s, rot: 8, anim: { in: 'spin', delay: 1, loop: 'wiggle' } });
      els.push({ type: 'sticker', id: 'd1', src: st(s1), x: W * 0.2, y: H * 0.12, w: 160 * s, h: 160 * s, rot: -10, anim: { in: 'pop', delay: 1.2, loop: 'float' } });
      break;
    }
    case 'arch': {
      els.push({ type: 'shape', id: 'arch', shape: 'arch', fill: { type: 'solid', color: pal.dark ? 'rgba(255,255,255,0.94)' : pal.panel }, x: cx, y: H * 0.47, w: W * 0.72, h: H * (tall ? 0.7 : 0.78), anim: { in: 'rise', delay: 0 } });
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: cx, y: H * 0.34, w: 300 * s, h: 300 * s, anim: { in: 'pop', delay: 0.4, loop: 'float' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('playfair'), weight: 700, size: 92 * s, x: cx, y: H * 0.58, w: W * 0.6, h: 220 * s, color: pal.dark ? '#2a2233' : pal.ink, anim: { in: 'fade', delay: 0.8 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), size: 38 * s, x: cx, y: H * 0.72, w: W * 0.56, h: 120 * s, color: pal.dark ? '#4a4057' : pal.ink2, anim: { in: 'fade', delay: 1.2 } }));
      els.push({ type: 'sticker', id: 'd1', src: st(s1), x: W * 0.12, y: H * 0.92, w: 130 * s, h: 130 * s, anim: { in: 'pop', delay: 1.4, loop: 'swing' } });
      els.push({ type: 'sticker', id: 'd2', src: st(s2), x: W * 0.88, y: H * 0.92, w: 130 * s, h: 130 * s, anim: { in: 'pop', delay: 1.6, loop: 'swing' } });
      break;
    }
    case 'polaroid': {
      patternKind = QUIET.has(occ.slug) ? 'none' : 'hearts';
      els.push({ type: 'image', id: 'photo', role: 'photo', src: st(s0), mask: 'polaroid', zoom: 0.62, x: cx, y: H * 0.38, w: W * 0.6, h: W * 0.6, rot: -4, anim: { in: 'drop', delay: 0.1 } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('caveat'), weight: 700, size: 120 * s, x: cx, y: H * (tall ? 0.73 : 0.76), w: W * 0.84, h: 220 * s, color: pal.ink, rot: -2, anim: { in: 'type', delay: 0.7, dur: 1.3 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('caveat'), size: 54 * s, x: cx, y: H * (tall ? 0.85 : 0.9), w: W * 0.76, h: 120 * s, color: pal.ink2, anim: { in: 'fade', delay: 1.8 } }));
      els.push({ type: 'sticker', id: 'd1', src: st(s1), x: W * 0.8, y: H * 0.17, w: 150 * s, h: 150 * s, rot: 14, anim: { in: 'pop', delay: 1, loop: 'wiggle' } });
      break;
    }
    case 'blob': {
      patternKind = 'sprinkles';
      els.push({ type: 'shape', id: 'blob', shape: 'blob', seed, fill: { type: 'solid', color: pal.dark ? 'rgba(255,255,255,0.12)' : pal.panel }, x: cx, y: H * 0.36, w: 560 * s, h: 560 * s, anim: { in: 'zoom', delay: 0, loop: 'pulse' } });
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: cx, y: H * 0.36, w: 360 * s, h: 360 * s, anim: { in: 'pop', delay: 0.3, loop: 'float' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('righteous'), size: 104 * s, x: cx, y: H * 0.68, w: W * 0.84, h: 240 * s, color: pal.ink, anim: { in: 'pop', delay: 0.7 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('comfortaa'), weight: 700, size: 42 * s, x: cx, y: H * 0.82, w: W * 0.74, h: 120 * s, color: pal.ink2, anim: { in: 'rise', delay: 1.1 } }));
      break;
    }
    case 'minimal': {
      frame = { kind: 'corners', color: pal.accent, width: 4 * s, inset: 60 * s };
      bg = pal.dark ? bg : { type: 'solid', color: '#fffdf8' };
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: W * 0.28, y: H * 0.24, w: 200 * s, h: 200 * s, anim: { in: 'fade', delay: 0.2, loop: 'float' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('fraunces'), weight: 700, align: 'left', size: 112 * s, x: W * 0.5, y: H * 0.52, w: W * 0.72, h: 320 * s, color: pal.ink, anim: { in: 'blur', delay: 0.5 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), align: 'left', size: 40 * s, x: W * 0.5, y: H * 0.7, w: W * 0.72, h: 120 * s, color: pal.ink2, anim: { in: 'fade', delay: 1.1 } }));
      break;
    }
    case 'glow': {
      patternKind = QUIET.has(occ.slug) ? 'none' : 'stars';
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: cx, y: H * 0.3, w: 340 * s, h: 340 * s, anim: { in: 'zoom', delay: 0.1, loop: 'float' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('pacifico'), size: 116 * s, x: cx, y: H * 0.6, w: W * 0.84, h: 260 * s, color: pal.ink, shadow: { color: pal.accent, blur: 40 * s, x: 0, y: 0 }, anim: { in: 'blur', delay: 0.6, loop: 'shimmer' } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), size: 44 * s, x: cx, y: H * 0.76, w: W * 0.74, h: 130 * s, color: pal.ink2, anim: { in: 'fade', delay: 1.3 } }));
      break;
    }
    case 'burst': {
      patternKind = 'stripes';
      els.push({ type: 'shape', id: 'burst', shape: 'burst', fill: { type: 'solid', color: pal.accent }, x: cx, y: H * 0.47, w: W * 0.9, h: W * 0.9, anim: { in: 'spin', delay: 0, loop: 'spin' } });
      els.push({ type: 'shape', id: 'disc', shape: 'circle', fill: { type: 'solid', color: pal.panel }, x: cx, y: H * 0.47, w: W * 0.66, h: W * 0.66, anim: { in: 'zoom', delay: 0.2 } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('shrikhand'), size: 96 * s, x: cx, y: H * 0.45, w: W * 0.52, h: W * 0.4, color: pal.dark ? '#2a2233' : pal.ink, anim: { in: 'pop', delay: 0.5 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('montserrat'), weight: 700, size: 40 * s, x: cx, y: H * 0.85, w: W * 0.8, h: 120 * s, color: pal.ink, anim: { in: 'rise', delay: 1 } }));
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: W * 0.8, y: H * 0.2, w: 200 * s, h: 200 * s, rot: 12, anim: { in: 'drop', delay: 0.9, loop: 'wiggle' } });
      els.push({ type: 'sticker', id: 'd1', src: st(s1), x: W * 0.2, y: H * 0.72, w: 170 * s, h: 170 * s, rot: -12, anim: { in: 'drop', delay: 1.1, loop: 'wiggle' } });
      break;
    }
    case 'ribbon': {
      patternKind = occ.kind === 'holiday' ? 'snowflakes' : 'bokeh';
      if (occ.effect === 'lanterns') patternKind = 'lanterns';
      if (occ.effect === 'hearts' || occ.effect === 'petals') patternKind = 'petals';
      els.push({ type: 'sticker', id: 'main', src: st(s0), x: cx, y: H * 0.28, w: 330 * s, h: 330 * s, anim: { in: 'drop', delay: 0.1, loop: 'swing' } });
      els.push({ type: 'shape', id: 'ribbon', shape: 'ribbon', fill: { type: 'solid', color: pal.accent }, x: cx, y: H * 0.56, w: W * 0.96, h: 250 * s, anim: { in: 'slide', delay: 0.4 } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('abril'), size: 84 * s, x: cx, y: H * 0.56, w: W * 0.72, h: 150 * s, color: pal.dark ? '#ffffff' : '#ffffff', shadow: { color: 'rgba(0,0,0,0.18)', blur: 6 * s, x: 0, y: 3 * s }, anim: { in: 'fade', delay: 0.8 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('cormorant'), weight: 700, size: 50 * s, x: cx, y: H * 0.74, w: W * 0.76, h: 140 * s, color: pal.ink, anim: { in: 'rise', delay: 1.2 } }));
      els.push({ type: 'sticker', id: 'd1', src: st(s1), x: W * 0.18, y: H * 0.88, w: 140 * s, h: 140 * s, anim: { in: 'pop', delay: 1.4, loop: 'float' } });
      els.push({ type: 'sticker', id: 'd2', src: st(s2 ?? s1), x: W * 0.82, y: H * 0.88, w: 140 * s, h: 140 * s, anim: { in: 'pop', delay: 1.6, loop: 'float' } });
      break;
    }
    case 'pop3d': {
      camera = 'push';
      patternKind = 'confetti';
      els.push({ type: 'shape', id: 'halo', shape: 'circle', fill: { type: 'radial', cx: 0.5, cy: 0.5, stops: [[0, dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']] }, x: cx, y: H * 0.34, w: 640 * s, h: 640 * s, z: 0.1, anim: { in: 'zoom', delay: 0, loop: 'breathe' } });
      els.push({ type: 'sticker', id: 'main', src: st3(s0), x: cx, y: H * 0.34, w: 460 * s, h: 460 * s, anim: { in: 'bounce', delay: 0.15, dur: 1.1, loop: 'hover3d' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('rubik'), weight: 700, size: 112 * s, x: cx, y: H * (tall ? 0.64 : 0.68), w: W * 0.86, h: 250 * s, color: pal.ink, letterSpacing: -0.01, anim: { in: 'letters', delay: 0.7, dur: 1.2 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), weight: 700, size: 44 * s, x: cx, y: H * (tall ? 0.78 : 0.85), w: W * 0.74, h: 120 * s, color: pal.ink2, anim: { in: 'rise3d', delay: 1.5 } }));
      if (!quiet) fx.push({ kind: 'shine', amount: 0.8 });
      break;
    }
    case 'stack': {
      patternKind = 'grid';
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('bebas'), uppercase: true, align: 'left', size: 230 * s, lineHeight: 0.9, x: W * 0.47, y: H * 0.4, w: W * 0.8, h: H * 0.46, color: pal.ink, anim: { in: 'tilt', delay: 0.1, dur: 1.1 } }));
      els.push({ type: 'shape', id: 'rule', shape: 'line', fill: { type: 'solid', color: pal.accent }, x: W * 0.27, y: H * 0.68, w: W * 0.36, h: 10 * s, anim: { in: 'unfold', delay: 0.8 } });
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('montserrat'), weight: 700, align: 'left', size: 42 * s, x: W * 0.47, y: H * 0.77, w: W * 0.8, h: 120 * s, color: pal.ink2, anim: { in: 'rise', delay: 1.1 } }));
      els.push({ type: 'sticker', id: 'main', src: st3(s0), x: W * 0.8, y: H * (tall ? 0.9 : 0.88), w: 230 * s, h: 230 * s, rot: 8, anim: { in: 'flip', delay: 1.2, dur: 1, loop: 'hover3d' } });
      break;
    }
    case 'trio': {
      camera = 'parallax';
      patternKind = 'sprinkles';
      const row = [s1 ?? s0, s0, s2 ?? s0];
      row.forEach((n, k) => {
        const big = k === 1;
        els.push({ type: 'sticker', id: big ? 'main' : `d${k}`, src: st3(n), x: W * (0.24 + k * 0.26), y: H * (big ? 0.27 : 0.32), w: (big ? 330 : 230) * s, h: (big ? 330 : 230) * s, rot: big ? 0 : k === 0 ? -10 : 10, anim: { in: 'bounce', delay: 0.15 + k * 0.18, dur: 1, loop: big ? 'hover3d' : 'float' } });
      });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('baloo'), weight: 700, size: 116 * s, x: cx, y: H * (tall ? 0.6 : 0.64), w: W * 0.86, h: 250 * s, color: pal.ink, anim: { in: 'wave', delay: 0.9, dur: 1.2 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), weight: 700, size: 44 * s, x: cx, y: H * (tall ? 0.75 : 0.83), w: W * 0.76, h: 130 * s, color: pal.ink2, anim: { in: 'rise', delay: 1.6 } }));
      break;
    }
    case 'window': {
      camera = 'parallax';
      els.push({ type: 'shape', id: 'disc', shape: 'circle', fill: dark ? { type: 'radial', cx: 0.5, cy: 0.35, stops: [[0, 'rgba(255,255,255,0.28)'], [1, 'rgba(255,255,255,0.06)']] } : { type: 'radial', cx: 0.5, cy: 0.3, stops: [[0, '#ffffff'], [1, pal.panel]] }, stroke: { color: pal.accent, width: 6 * s }, x: cx, y: H * 0.33, w: 560 * s, h: 560 * s, z: 0.15, anim: { in: 'unfold', delay: 0, dur: 1 } });
      els.push({ type: 'sticker', id: 'main', src: st3(s0), x: cx, y: H * 0.33, w: 380 * s, h: 380 * s, anim: { in: 'rise3d', delay: 0.45, dur: 1.1, loop: quiet ? 'breathe' : 'hover3d' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('fraunces'), weight: 700, size: 100 * s, x: cx, y: H * (tall ? 0.63 : 0.68), w: W * 0.8, h: 230 * s, color: pal.ink, anim: { in: quiet ? 'blur' : 'rise3d', delay: 1 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), size: 42 * s, x: cx, y: H * (tall ? 0.77 : 0.85), w: W * 0.72, h: 130 * s, color: pal.ink2, anim: { in: 'fade', delay: 1.5 } }));
      if (!quiet) fx.push({ kind: 'bokeh', amount: 0.7 });
      break;
    }
    case 'ticket': {
      frame = { kind: 'dashed', color: pal.accent, width: 5 * s, inset: 40 * s };
      els.push({ type: 'shape', id: 'panel', shape: 'rect', radius: 40 * s, fill: { type: 'solid', color: dark ? 'rgba(255,255,255,0.94)' : '#ffffff' }, stroke: { color: pal.accent, width: 4 * s }, x: cx, y: H * 0.55, w: W * 0.78, h: H * (tall ? 0.5 : 0.56), anim: { in: 'swing', delay: 0.1, dur: 1.4 } });
      els.push({ type: 'sticker', id: 'main', src: st3(s0), x: cx, y: H * 0.2, w: 280 * s, h: 280 * s, anim: { in: 'drop', delay: 0.5, loop: 'swing' } });
      els.push({ type: 'shape', id: 'rule', shape: 'line', fill: { type: 'solid', color: pal.accent }, x: cx, y: H * 0.41, w: 160 * s, h: 5 * s, anim: { in: 'unfold', delay: 0.8 } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('playfair'), weight: 700, size: 96 * s, x: cx, y: H * 0.53, w: W * 0.64, h: 220 * s, color: onPanel, anim: { in: 'letters', delay: 1, dur: 1.1 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), size: 38 * s, x: cx, y: H * 0.69, w: W * 0.62, h: 120 * s, color: dark ? '#4a4057' : pal.ink2, anim: { in: 'rise', delay: 1.6 } }));
      break;
    }
    case 'neon': {
      camera = 'orbit';
      patternKind = 'stars';
      els.push({ type: 'sticker', id: 'main', src: st3(s0), x: cx, y: H * 0.29, w: 330 * s, h: 330 * s, anim: { in: 'flip', delay: 0.2, dur: 1.2, loop: 'glint' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('righteous'), size: 118 * s, x: cx, y: H * 0.6, w: W * 0.86, h: 260 * s, color: '#ffffff', stroke: { color: pal.accent, width: 3 * s }, shadow: { color: pal.accent, blur: 46 * s, x: 0, y: 0 }, anim: { in: 'scatter', delay: 0.6, dur: 1.4, loop: 'shimmer' } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('montserrat'), weight: 700, size: 40 * s, x: cx, y: H * 0.77, w: W * 0.74, h: 120 * s, color: pal.ink2, anim: { in: 'blur', delay: 1.7 } }));
      fx.push({ kind: 'aurora', amount: 1 });
      break;
    }
    case 'garland': {
      frame = { kind: 'scallop', color: pal.accent, width: 6 * s, inset: 30 * s };
      const g = [s1, s0, s2, s3, s1].filter(Boolean) as string[];
      g.forEach((n, k) => {
        const f = (k + 0.5) / g.length;
        els.push({ type: 'sticker', id: k === 1 ? 'main' : `g${k}`, src: st3(n), x: W * (0.1 + f * 0.8), y: H * 0.15 + Math.sin(f * Math.PI) * 50 * s, w: 150 * s, h: 150 * s, rot: (f - 0.5) * 24, anim: { in: 'swing', delay: 0.1 + k * 0.12, dur: 1.3, loop: 'swing' } });
      });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('lobster'), size: 128 * s, x: cx, y: H * 0.47, w: W * 0.84, h: 300 * s, color: pal.ink, anim: { in: 'letters', delay: 0.8, dur: 1.2 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), weight: 700, size: 46 * s, x: cx, y: H * 0.68, w: W * 0.74, h: 140 * s, color: pal.ink2, anim: { in: 'rise', delay: 1.6 } }));
      els.push({ type: 'sticker', id: 'foot', src: st3(s0), x: cx, y: H * (tall ? 0.85 : 0.86), w: 200 * s, h: 200 * s, anim: { in: 'pop', delay: 1.9, loop: 'float' } });
      if (!quiet) fx.push({ kind: 'streamers', amount: 0.6 });
      break;
    }
    case 'postcard': {
      frame = { kind: 'inset', color: pal.accent, width: 3 * s, inset: 34 * s };
      bg = dark ? bg : { type: 'solid', color: '#fdf8f0' };
      els.push({ type: 'shape', id: 'stamp', shape: 'rect', radius: 8 * s, fill: { type: 'solid', color: dark ? 'rgba(255,255,255,0.9)' : pal.panel === '#ffffff' ? '#fff' : pal.panel }, stroke: { color: pal.accent, width: 5 * s }, x: W * 0.8, y: H * 0.15, w: 210 * s, h: 250 * s, rot: 4, anim: { in: 'flip', delay: 0.1 } });
      els.push({ type: 'sticker', id: 'main', src: st3(s0), x: W * 0.8, y: H * 0.15, w: 160 * s, h: 160 * s, rot: 4, anim: { in: 'pop', delay: 0.5, loop: quiet ? 'none' : 'glint' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('caveat'), weight: 700, align: 'left', size: 132 * s, x: W * 0.44, y: H * 0.45, w: W * 0.74, h: 340 * s, color: pal.ink, rot: -3, anim: { in: 'type', delay: 0.7, dur: 1.5 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('caveat'), align: 'left', size: 58 * s, x: W * 0.44, y: H * 0.68, w: W * 0.74, h: 160 * s, color: pal.ink2, rot: -2, anim: { in: 'fade', delay: 2 } }));
      els.push({ type: 'shape', id: 'line1', shape: 'line', fill: { type: 'solid', color: pal.accent }, x: W * 0.44, y: H * 0.83, w: W * 0.6, h: 3 * s, anim: { in: 'unfold', delay: 2.3 } });
      break;
    }
    case 'spotlight': {
      camera = quiet ? 'none' : 'push';
      els.push({ type: 'shape', id: 'beam', shape: 'circle', fill: { type: 'radial', cx: 0.5, cy: 0.5, stops: [[0, dark ? 'rgba(255,240,200,0.35)' : 'rgba(255,255,255,0.95)'], [0.6, dark ? 'rgba(255,240,200,0.08)' : 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']] }, x: cx, y: H * 0.36, w: W * 1.1, h: W * 1.1, z: 0.05, anim: { in: 'fade', delay: 0, dur: 1.4, loop: 'breathe' } });
      els.push({ type: 'sticker', id: 'main', src: st3(s0), x: cx, y: H * 0.34, w: 400 * s, h: 400 * s, anim: { in: 'rise3d', delay: 0.3, dur: 1.2, loop: quiet ? 'breathe' : 'glint' } });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('playfair'), weight: 700, size: 104 * s, x: cx, y: H * (tall ? 0.64 : 0.68), w: W * 0.8, h: 230 * s, color: pal.ink, anim: { in: 'blur', delay: 0.9, dur: 1.2 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('cormorant'), weight: 700, size: 50 * s, x: cx, y: H * (tall ? 0.78 : 0.86), w: W * 0.72, h: 140 * s, color: pal.ink2, anim: { in: 'fade', delay: 1.5 } }));
      if (!quiet) fx.push({ kind: 'glitter', amount: 0.5 }, { kind: 'shine', amount: 0.7 });
      break;
    }
    case 'orbit': {
      camera = 'orbit';
      patternKind = 'dots';
      els.push({ type: 'sticker', id: 'main', src: st3(s0), x: cx, y: H * 0.36, w: 340 * s, h: 340 * s, anim: { in: 'pop', delay: 0.1, loop: 'hover3d' } });
      const ring = [s1, s2, s3, s1].filter(Boolean) as string[];
      ring.forEach((n, k) => {
        const a = -Math.PI / 2 + (k + 0.5) * ((Math.PI * 2) / ring.length);
        els.push({ type: 'sticker', id: `o${k}`, src: st3(n), x: cx + Math.cos(a) * 300 * s, y: H * 0.36 + Math.sin(a) * 260 * s, w: 140 * s, h: 140 * s, rot: (k % 2 ? 1 : -1) * 12, anim: { in: 'spin', delay: 0.5 + k * 0.15, loop: 'float' } });
      });
      els.push(text({ id: 'headline', role: 'headline', text: headline, font: font('shrikhand'), size: 100 * s, x: cx, y: H * (tall ? 0.69 : 0.72), w: W * 0.86, h: 230 * s, color: pal.ink, anim: { in: 'wave', delay: 1, dur: 1.2 } }));
      els.push(text({ id: 'subline', role: 'subline', text: subline, font: font('nunito'), weight: 700, size: 42 * s, x: cx, y: H * (tall ? 0.82 : 0.88), w: W * 0.76, h: 120 * s, color: pal.ink2, anim: { in: 'rise', delay: 1.7 } }));
      break;
    }
  }
  const motif = !dark && ATELIER_LAYOUTS.has(t.layout) ? ATELIER_MOTIF.get(occ.slug) : undefined;
  if (motif) {
    const main = els.find((el) => el.type === 'sticker' && el.id === 'main');
    if (main?.type === 'sticker') main.src = `/stickers/atelier/${motif}.svg`;
  }
  void s3;
  return {
    v: 1,
    w: W,
    h: H,
    bg,
    pattern: patternKind === 'none' ? undefined : { kind: patternKind, color: pal.accent, color2: pal.accent2, opacity: (patternKind === 'bokeh' ? 0.5 : 1) * (pal.dark ? 0.35 : 0.28), seed, scale: s },
    frame,
    elements: els,
    effect,
    effects: fx,
    camera,
    music: occ.music,
    duration: 8,
  };
}

/** A neutral starter for "Start from blank". */
export function blankScene(format: FormatId = 'card'): Scene {
  const { w, h } = FORMATS[format];
  return {
    v: 1,
    w,
    h,
    bg: { type: 'linear', angle: 160, stops: [[0, '#fff1f6'], [1, '#efe8ff']] },
    elements: [],
    effect: 'none',
    duration: 8,
  };
}
