/**
 * YippeeWish scene model (v1).
 *
 * A card is a plain JSON "scene": a fixed logical canvas (w × h units) with a
 * background, an optional decorative pattern and frame, a list of elements and
 * an optional ambient particle effect + music track. The same scene drives:
 *   - the static HTML/CSS preview on SEO pages (src/components/CardPreview.astro)
 *   - the live canvas in the editor and on the recipient page
 *   - every export (PNG, PDF, MP4, GIF), frame by frame, deterministically.
 * See docs/ARCHITECTURE.md#scene-engine.
 */

export type ColorStop = [offset: number, color: string];

export type Fill =
  | { type: 'solid'; color: string }
  | { type: 'linear'; angle: number; stops: ColorStop[] }
  | { type: 'radial'; cx: number; cy: number; stops: ColorStop[] };

export type PatternKind =
  | 'none'
  | 'dots'
  | 'confetti'
  | 'hearts'
  | 'stars'
  | 'stripes'
  | 'sprinkles'
  | 'bokeh'
  | 'petals'
  | 'grid'
  | 'waves'
  | 'lanterns'
  | 'snowflakes';

export interface Pattern {
  kind: PatternKind;
  color: string;
  /** Optional second color (confetti, sprinkles, bokeh use both). */
  color2?: string;
  opacity: number;
  /** Density / size multiplier, 1 = default. */
  scale?: number;
  seed?: number;
}

export type FrameKind = 'none' | 'inset' | 'double' | 'dashed' | 'scallop' | 'corners' | 'arch';
export interface Frame {
  kind: FrameKind;
  color: string;
  width: number;
  inset?: number;
}

export type Effect =
  | 'none'
  | 'confetti'
  | 'snow'
  | 'hearts'
  | 'sparkles'
  | 'balloons'
  | 'petals'
  | 'fireworks'
  | 'bubbles'
  | 'lanterns'
  | 'bokeh'
  | 'glitter'
  | 'streamers'
  | 'aurora'
  | 'shine';

/**
 * One ambient effect layer. A scene can stack several (e.g. confetti + shine).
 * All parameters are multipliers around 1 so templates stay readable.
 */
export type EffectPlane = 'behind' | 'front' | 'after';

export interface EffectLayer {
  kind: Effect;
  /** Omitted = the original foreground behavior. */
  plane?: EffectPlane;
  /** For after-object placement. A removed anchor falls back to foreground. */
  after?: string;
  /** Particle count / strength, 0.2–2.5. */
  amount?: number;
  /** Motion speed, 0.5–3 (rounded internally so video loops stay seamless). */
  speed?: number;
  /** Particle size, 0.4–2.5. */
  size?: number;
  /** Optional single colour; omitted = the effect's own festive palette. */
  color?: string;
}

/** Whole-scene camera move that gives the flat card a sense of depth. */
export type CameraMove = 'none' | 'push' | 'parallax' | 'orbit';

export type AnimIn =
  | 'none' | 'fade' | 'pop' | 'rise' | 'drop' | 'zoom' | 'spin' | 'type' | 'blur' | 'slide'
  // 2.5D entrances (perspective is simulated with non-uniform scale + skew)
  | 'flip' | 'tilt' | 'bounce' | 'unfold' | 'rise3d' | 'swing'
  // Text only: per-letter (per-word for scripts that join letters)
  | 'letters' | 'wave' | 'scatter';
export type AnimLoop = 'none' | 'float' | 'pulse' | 'wiggle' | 'swing' | 'spin' | 'shimmer' | 'breathe' | 'hover3d' | 'glint';

export interface AnimSpec {
  in?: AnimIn;
  /** Seconds after scene start. */
  delay?: number;
  /** Entrance duration in seconds. */
  dur?: number;
  loop?: AnimLoop;
}

interface BaseEl {
  id: string;
  /** Centre position in scene units. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Rotation in degrees. */
  rot?: number;
  opacity?: number;
  anim?: AnimSpec;
  locked?: boolean;
  /** Optional role used by templates/i18n (e.g. "headline"). */
  role?: string;
  /** Depth 0 (far) … 1 (near) for camera parallax. Defaults by layer order. */
  z?: number;
  /** Mirror horizontally. */
  flipX?: boolean;
}

export interface TextEl extends BaseEl {
  type: 'text';
  text: string;
  font: string;
  size: number;
  weight?: number;
  italic?: boolean;
  color: string;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number;
  uppercase?: boolean;
  stroke?: { color: string; width: number };
  shadow?: { color: string; blur: number; x: number; y: number };
}

export interface StickerEl extends BaseEl {
  type: 'sticker';
  /** Site-relative URL of an SVG sticker, e.g. /stickers/balloon.svg */
  src: string;
}

export type ImageMask = 'none' | 'rounded' | 'circle' | 'heart' | 'arch' | 'polaroid' | 'star';
export interface ImageEl extends BaseEl {
  type: 'image';
  /** URL, blob: URL or data: URL. User photos never leave the device unless shared. */
  src: string;
  mask?: ImageMask;
  border?: { color: string; width: number };
  /** Focus point 0..1 for cover-cropping. */
  fx?: number;
  fy?: number;
  zoom?: number;
}

export type ShapeKind = 'rect' | 'circle' | 'heart' | 'star' | 'blob' | 'arch' | 'ribbon' | 'burst' | 'line';
export interface ShapeEl extends BaseEl {
  type: 'shape';
  shape: ShapeKind;
  fill: Fill;
  stroke?: { color: string; width: number };
  radius?: number;
  seed?: number;
}

export type El = TextEl | StickerEl | ImageEl | ShapeEl;

export interface Scene {
  v: 1;
  w: number;
  h: number;
  bg: Fill;
  pattern?: Pattern;
  frame?: Frame;
  elements: El[];
  /** Legacy single effect; `effects` wins when present. */
  effect?: Effect;
  effects?: EffectLayer[];
  camera?: CameraMove;
  /** Track id from src/engine/music.ts. */
  music?: string;
  /** Length of one animation loop in seconds (video export length). */
  duration?: number;
}

export type FormatId = 'card' | 'square' | 'story' | 'landscape' | 'postcard';
export const FORMATS: Record<FormatId, { w: number; h: number; label: string }> = {
  card: { w: 1000, h: 1400, label: '5:7 card' },
  square: { w: 1080, h: 1080, label: '1:1 square' },
  story: { w: 1080, h: 1920, label: '9:16 story' },
  landscape: { w: 1920, h: 1080, label: '16:9 landscape' },
  postcard: { w: 1500, h: 1000, label: '3:2 postcard' },
};
