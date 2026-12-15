/**
 * Time → element state. Pure functions; t is seconds since scene start.
 * t = Infinity yields the resting ("final") state used for still exports
 * and for users who prefer reduced motion.
 *
 * Motion language (docs/DESIGN.md#motion): springs, not linear tweens.
 * Perspective is simulated on a 2D canvas with non-uniform scale (sx/sy) and
 * skew, which reads as a real 3D turn at card sizes and costs nothing.
 */
import type { AnimSpec } from './types';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeOutQuint = (x: number) => 1 - Math.pow(1 - x, 5);
export const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
export const easeOutBack = (x: number, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);

/**
 * Damped spring 0 → 1, normalized to x ∈ [0,1] of the entrance duration.
 * Defaults match an Apple-style "bouncy but settled" spring
 * (≈ stiffness 100 / damping 12 / mass 1 over ~0.9 s).
 */
export function spring(x: number, stiffness = 9, damping = 0.55): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const t = x * 1.4;
  return clamp(1 - Math.exp(-stiffness * damping * t) * Math.cos(stiffness * Math.sqrt(1 - damping * damping) * t), -0.25, 1.25);
}
/** Softer, nearly critically damped spring for large moves. */
export const softSpring = (x: number) => spring(x, 7, 0.78);

export interface ElState {
  dx: number;
  dy: number;
  scale: number;
  /** Extra non-uniform scale for simulated 3D turns. */
  sx: number;
  sy: number;
  /** Horizontal skew (radians) for perspective tilt. */
  skew: number;
  rot: number;
  alpha: number;
  blur: number;
  /** 0..1 fraction of text revealed (typewriter). */
  reveal: number;
  /** Shade over the element while it faces away (0..1), sells the 3D turn. */
  shade: number;
  /** Light-sweep position for the "glint" loop, -1 = none, 0..1 across. */
  glint: number;
}

const REST: ElState = { dx: 0, dy: 0, scale: 1, sx: 1, sy: 1, skew: 0, rot: 0, alpha: 1, blur: 0, reveal: 1, shade: 0, glint: -1 };
export const restState = (): ElState => ({ ...REST });

/** Entrances that animate text glyph-by-glyph instead of as one block. */
export const GLYPH_ANIMS = new Set(['letters', 'wave', 'scatter']);

export function elementState(anim: AnimSpec | undefined, t: number, size: number, index = 0, loopLen = 8): ElState {
  if (!anim || !Number.isFinite(t)) return { ...REST };
  const st: ElState = { ...REST };
  const delay = anim.delay ?? 0;
  const dur = anim.dur ?? 0.9;
  const p = clamp((t - delay) / dur);
  switch (anim.in ?? 'none') {
    case 'fade':
      st.alpha = easeOutCubic(p);
      break;
    case 'pop': {
      const sp = spring(p);
      st.scale = 0.2 + 0.8 * sp;
      st.alpha = clamp(p * 4);
      break;
    }
    case 'rise':
      st.dy = (1 - softSpring(p)) * size * 0.35;
      st.alpha = easeOutCubic(p);
      break;
    case 'drop':
      st.dy = -(1 - spring(p)) * size * 0.6;
      st.alpha = clamp(p * 3);
      break;
    case 'slide':
      st.dx = -(1 - softSpring(p)) * size * 0.6;
      st.alpha = easeOutCubic(p);
      break;
    case 'zoom':
      st.scale = 1.6 - 0.6 * easeOutQuint(p);
      st.alpha = easeOutCubic(p);
      st.blur = (1 - easeOutCubic(p)) * 10;
      break;
    case 'spin':
      st.rot = (1 - easeOutBack(p)) * -180;
      st.scale = 0.3 + 0.7 * easeOutBack(p);
      st.alpha = clamp(p * 3);
      break;
    case 'blur':
      st.blur = (1 - easeOutCubic(p)) * 18;
      st.alpha = easeOutCubic(p);
      st.scale = 1.04 - 0.04 * easeOutCubic(p);
      break;
    case 'type':
      st.reveal = p;
      break;
    case 'flip': {
      // Card turns around its vertical axis: 180° → 0°, back face shaded.
      const a = (1 - spring(p, 8, 0.62)) * Math.PI;
      st.sx = Math.cos(a);
      st.shade = clamp(Math.sin(a) * 0.55);
      st.skew = Math.sin(a) * 0.12;
      st.alpha = clamp(p * 5);
      break;
    }
    case 'tilt': {
      // Falls back from the screen around the bottom edge (rotateX 75° → 0°).
      const a = (1 - softSpring(p)) * 1.3;
      st.sy = Math.cos(a);
      st.skew = -Math.sin(a) * 0.18;
      st.dy = Math.sin(a) * size * 0.25;
      st.scale = 1 + Math.sin(a) * 0.15;
      st.alpha = clamp(p * 3);
      st.shade = Math.sin(a) * 0.25;
      break;
    }
    case 'bounce': {
      // Drop with squash & stretch on landing.
      const fall = clamp(p / 0.45);
      const land = clamp((p - 0.45) / 0.55);
      if (p < 0.45) {
        st.dy = -(1 - fall * fall) * size * 1.1;
        st.sy = 1 + 0.15 * fall;
        st.sx = 1 - 0.08 * fall;
      } else {
        const sq = Math.exp(-6 * land) * Math.cos(land * 18);
        st.sy = 1 - 0.22 * sq;
        st.sx = 1 + 0.18 * sq;
        st.dy = size * 0.11 * sq * 0.5;
      }
      st.alpha = clamp(p * 6);
      break;
    }
    case 'unfold': {
      const sp = spring(p, 8, 0.6);
      st.sy = clamp(sp, 0.02, 1.25);
      st.skew = (1 - clamp(sp)) * 0.3;
      st.alpha = clamp(p * 4);
      st.shade = (1 - clamp(sp)) * 0.4;
      break;
    }
    case 'rise3d': {
      // Comes up from depth: small, blurred and low → sharp in place.
      const sp = softSpring(p);
      st.scale = 0.55 + 0.45 * sp;
      st.dy = (1 - sp) * size * 0.5;
      st.blur = (1 - easeOutCubic(p)) * 14;
      st.alpha = easeOutCubic(p);
      st.sy = 1 - (1 - sp) * 0.35;
      break;
    }
    case 'swing': {
      // Hangs from a pin and swings into rest.
      const k = Math.exp(-4.2 * p) * Math.cos(p * 14);
      st.rot = k * 38;
      st.dy = -(1 - easeOutCubic(clamp(p * 2.5))) * size * 0.5;
      st.alpha = clamp(p * 5);
      break;
    }
    case 'letters':
    case 'wave':
    case 'scatter':
      // Handled per glyph by the text renderer (see glyphState).
      break;
  }
  const lt = Math.max(0, t - delay - dur);
  const ph = index * 0.7;
  // Loop rates are whole cycles per loopLen so exports loop seamlessly.
  const w = (cycles: number) => (Math.PI * 2 * cycles) / loopLen;
  switch (anim.loop ?? 'none') {
    case 'float':
      st.dy += Math.sin(lt * w(2) + ph) * size * 0.03;
      break;
    case 'pulse':
      st.scale *= 1 + Math.sin(lt * w(4) + ph) * 0.035;
      break;
    case 'breathe':
      st.scale *= 1 + Math.sin(lt * w(1) + ph) * 0.045;
      st.alpha *= 0.94 + 0.06 * Math.sin(lt * w(1) + ph);
      break;
    case 'wiggle':
      st.rot += Math.sin(lt * w(6) + ph) * 4;
      break;
    case 'swing':
      st.rot += Math.sin(lt * w(2) + ph) * 8;
      break;
    case 'spin':
      st.rot += (lt * 360) / loopLen;
      break;
    case 'shimmer':
      st.alpha *= 0.82 + 0.18 * Math.sin(lt * w(5) + ph);
      break;
    case 'hover3d': {
      // Slow turn left/right on the Y axis with a lift, like a hovering 3D object.
      const a = Math.sin(lt * w(1) + ph);
      st.sx *= 1 - 0.12 * Math.abs(a);
      st.skew += a * 0.06;
      st.dy += Math.cos(lt * w(2) + ph) * size * 0.025;
      break;
    }
    case 'glint': {
      // One light sweep per half loop, resting in between.
      const c = ((lt + index * 0.37) % (loopLen / 2)) / (loopLen / 2);
      st.glint = c < 0.35 ? c / 0.35 : -1;
      break;
    }
  }
  return st;
}

/** Per-glyph state for 'letters' | 'wave' | 'scatter' text entrances. */
export interface GlyphState {
  dx: number;
  dy: number;
  rot: number;
  scale: number;
  alpha: number;
}
export function glyphState(kind: string, t: number, delay: number, dur: number, i: number, n: number, size: number, seed: number): GlyphState {
  if (!Number.isFinite(t)) return { dx: 0, dy: 0, rot: 0, scale: 1, alpha: 1 };
  // Stagger spreads the cascade over ~60% of the duration regardless of length.
  const stagger = Math.min(0.06, (dur * 0.9) / Math.max(1, n));
  const p = clamp((t - delay - i * stagger) / (dur * 0.7));
  const r1 = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  const rnd = r1 - Math.floor(r1);
  const rnd2 = (rnd * 7.31) % 1;
  switch (kind) {
    case 'letters': {
      const sp = spring(p, 9, 0.5);
      return { dx: 0, dy: (1 - sp) * size * 0.9, rot: (1 - sp) * 18, scale: 0.6 + 0.4 * clamp(sp, 0, 1.2), alpha: clamp(p * 3) };
    }
    case 'wave': {
      const sp = spring(p, 10, 0.42);
      return { dx: 0, dy: -(1 - sp) * size * 0.6, rot: 0, scale: clamp(sp, 0, 1.3), alpha: clamp(p * 4) };
    }
    case 'scatter':
    default: {
      const sp = softSpring(p);
      const k = 1 - sp;
      return { dx: (rnd - 0.5) * size * 6 * k, dy: (rnd2 - 0.5) * size * 4 * k, rot: (rnd - 0.5) * 240 * k, scale: 1 + k * 0.8, alpha: clamp(p * 2.5) };
    }
  }
}
