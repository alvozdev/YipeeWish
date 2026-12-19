import { layoutText } from './render';
import { FORMATS, type El, type FormatId } from './types';

export type Position = { x: number; y: number };
export type FormatPlacement = {
  x?: number;
  y?: number;
  originFormat?: FormatId;
  placements?: Partial<Record<FormatId, Position>>;
};

type Extents = { left: number; right: number; top: number; bottom: number };

export function originFormat(current: FormatId, design?: FormatId, placement?: FormatPlacement): FormatId {
  return placement?.originFormat ?? design ?? current;
}

/** Editing another format must not overwrite the reference-frame placement. */
export function placeInFormat(placement: FormatPlacement, current: FormatId, origin: FormatId, point: Position) {
  if (current === origin) {
    placement.x = point.x;
    placement.y = point.y;
  } else {
    (placement.placements ??= {})[current] = point;
  }
}

export function positionInFormat(placement: FormatPlacement | undefined, format: FormatId) {
  return placement?.placements?.[format] ?? placement;
}

/** Geometric resting bounds, before translation. The Polaroid matte has a
 * deliberately deeper lower edge; shadow and transient animation overshoot
 * aren't part of the artwork silhouette. */
export function restingBounds(el: El, ctx?: CanvasRenderingContext2D | null): Extents {
  let left = -el.w / 2, right = el.w / 2, top = -el.h / 2, bottom = el.h / 2;
  if (el.type === 'image') {
    if (el.mask === 'polaroid') {
      const pad = Math.min(el.w, el.h) * 0.05;
      left -= pad; right += pad; top -= pad; bottom += 4 * pad;
    } else if (el.border?.width) {
      const pad = el.border.width / 2;
      left -= pad; right += pad; top -= pad; bottom += pad;
    }
  }
  if (el.type === 'shape' && el.stroke?.width) {
    const pad = el.stroke.width / 2;
    left -= pad; right += pad; top -= pad; bottom += pad;
  }
  if (el.type === 'text') {
    if (ctx) {
      ctx.save();
      try {
        const laid = layoutText(ctx, el);
        const textX = el.align === 'left' ? -el.w / 2 : el.align === 'right' ? el.w / 2 : 0;
        ctx.textAlign = el.align ?? 'center';
        ctx.textBaseline = 'middle';
        const firstY = -(laid.lines.length - 1) * laid.lineH / 2;
        for (const [i, line] of laid.lines.entries()) {
          const m = ctx.measureText(line);
          const y = firstY + i * laid.lineH;
          if ([m.actualBoundingBoxLeft,m.actualBoundingBoxRight,m.actualBoundingBoxAscent,m.actualBoundingBoxDescent].every(Number.isFinite)) {
            left = Math.min(left, textX - m.actualBoundingBoxLeft);
            right = Math.max(right, textX + m.actualBoundingBoxRight);
            top = Math.min(top, y - m.actualBoundingBoxAscent);
            bottom = Math.max(bottom, y + m.actualBoundingBoxDescent);
          }
        }
      } finally { ctx.restore(); }
    }
    if (el.stroke?.width) {
      const pad = el.stroke.width / 2;
      left -= pad; right += pad; top -= pad; bottom += pad;
    }
  }
  if (el.flipX) [left, right] = [-right, -left];
  const theta = (el.rot ?? 0) * Math.PI / 180;
  const c = Math.cos(theta), s = Math.sin(theta);
  const corners = [[left, top], [left, bottom], [right, top], [right, bottom]]
    .map(([x, y]) => ({ x: x * c - y * s, y: x * s + y * c }));
  return {
    left: Math.min(...corners.map(p => p.x)),
    right: Math.max(...corners.map(p => p.x)),
    top: Math.min(...corners.map(p => p.y)),
    bottom: Math.max(...corners.map(p => p.y)),
  };
}

/** Fit a clone built for a different aspect ratio. Do not write auto-fit
 * coordinates to the draft, or the artwork will drift when formats repeat. */
export function fitRestingElement(el: El, w: number, h: number, ctx?: CanvasRenderingContext2D | null, manual = false) {
  const margin = Math.min(w, h) / 100;
  let box = restingBounds(el, ctx);
  const usableW = w - 2 * margin, usableH = h - 2 * margin;
  // Text wraps again after scaling. Fit its new resting bounds, not stale
  // metrics at the old size; keep proportional changes only.
  for (let i = 0; i < 3; i++) {
    const scale = Math.min(1, usableW / (box.right - box.left), usableH / (box.bottom - box.top));
    if (!(scale < 0.999999)) break;
    el.w *= scale; el.h *= scale;
    if (el.type === 'text') {
      el.size *= scale;
      if (el.stroke) el.stroke = { ...el.stroke, width: el.stroke.width * scale };
    } else if (el.type === 'image' && el.border) {
      el.border = { ...el.border, width: el.border.width * scale };
    } else if (el.type === 'shape' && el.stroke) {
      el.stroke = { ...el.stroke, width: el.stroke.width * scale };
    }
    box = restingBounds(el, ctx);
  }
  if (!manual) {
    el.x = Math.max(margin - box.left, Math.min(el.x, w - margin - box.right));
    el.y = Math.max(margin - box.top, Math.min(el.y, h - margin - box.bottom));
  }
}

export function adaptRestingElement(el: El, source: FormatId, target: FormatId, ctx?: CanvasRenderingContext2D | null, manual = false) {
  if (source === target) return;
  const { w, h } = FORMATS[target];
  fitRestingElement(el, w, h, ctx, manual);
}
