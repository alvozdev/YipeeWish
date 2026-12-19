import { resolveRecipientLocale, recipientDate, recipientText, recipientOpening, RECIPIENT_LOCALE_KEY, type RecipientLocale } from './recipient-locale';
/**
 * Interactive preview build of YippeeWish: home, studio and recipient view in
 * one page, running the real scene engine. Bundled with esbuild into app.js.
 * The production site is the Astro SSG build; this file only powers the preview.
 */
import { recipientDedication } from '../src/data/recipient-editions';
import { OCCASIONS, OCCASION_BY_SLUG } from '../src/data/occasions';
import { LAYOUT_NAME, COLLECTIONS, layoutDetail } from '../src/data/layout-labels';
import { PALETTES, PALETTE_BY_ID } from '../src/data/palettes';
import { TEMPLATES, LAYOUTS, TEMPLATE_BY_ID, templatesFor, premiumTemplatesFor, premiumTitle, buildScene, type Template } from '../src/data/templates';
import { renderScene, loadAssets, type AssetMap } from '../src/engine/render';
import { adaptRestingElement, originFormat, placeInFormat, positionInFormat, type FormatPlacement } from '../src/engine/fit-format';
import { FONTS, ensureFonts, fontStack } from '../src/engine/fonts';
import { TRACKS, renderTrack, renderLoop } from '../src/engine/music';
import { CC0_RECORDING_IDS, CURATED_RECORDINGS } from '../src/engine/curated-recordings';
import { EFFECT_INFO, drawEffect } from '../src/engine/particles';
import { SITE_URL, SITE_HOST } from '../src/config/site';
import { analyticsEnabled, getConsent, setConsent, loadAnalytics } from '../src/lib/analytics';
import { FORMATS, type El, type FormatId, type Scene, type Effect, type TextEl, type ShapeKind, type EffectLayer, type CameraMove, type AnimSpec, type AnimIn, type AnimLoop } from '../src/engine/types';
import STICKER_DATA from '../src/data/stickers.json';
import DATA from './data.json';
import { installHorizontalScroll } from './hscroll';
import { MATCH_RECIPIENTS, matchHomeBrief } from './home-match';
import { RECIPIENT_POSTERS } from './home-recipient-posters';
import { changedStudioMotion } from './studio-motion';
import { DEFAULT_SCENE_SECONDS, STUDIO_SCENE_SECONDS, studioSeconds, sceneSeconds, gifFrameDelayMs, mp4Profile, type StudioSeconds } from '../src/lib/scene-duration';
import { clampOrbit, orbitIntent, orbitDragPhase, orbitWheelDelta, orbitWheelPhase, settleOrbitWheel } from './hero-orbit-input';
import { gsap } from 'gsap';
import { retryCache } from '../src/lib/retry-cache';
import { editionOpening } from './reveal-editions';
import { bindOpeningGesture, gestureIcon, gestureName } from './opening-gesture';
import { REVEALS, MATERIALS, ACCENTS, FOILS, LINERS, QUIET, defaultDelivery, normDelivery, mountReveal, revealOption, makeSfx, celebrate, type Delivery, type RevealKind, type RevealRun } from './reveal';
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, QUALITY_HIGH, QUALITY_MEDIUM, canEncodeVideo, canEncodeAudio } from 'mediabunny';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { PDFDocument } from 'pdf-lib';
import QRCode from 'qrcode';
import { BUNDLED_ART, CARD_ID, MAX_CARD_BYTES, MAX_PHOTOS, MAX_PHOTO_SIDE, cardUrl, inviteUrl, groupOrganizerUrl, type SharedCard, type Signature } from '../src/lib/shared-card';
import { stripLinks, hasQRCode } from '../src/lib/safety';

type Msg = { t: string; tone: string };
const OCC: Record<string, { name: string; headlines: string[]; sublines: string[]; intro: string; messages: Msg[] }> = (DATA as any).occ;
type StickerItem = { id: string; file: string; cat: string; tags: string[] };
type StickerPack = { id: string; label: string; license: string; source: string; attribution?: string; items: StickerItem[] };
const PACKS: StickerPack[] = (STICKER_DATA as any).packs;
const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const assets: AssetMap = new Map();
const sharedPage = /^\/card\/?$/.test(location.pathname);
const incomingId = sharedPage ? new URLSearchParams(location.search).get('id') ?? '' : '';
const managementToken = sharedPage ? new URLSearchParams(location.hash.slice(1)).get('manage') ?? '' : '';
let incomingCard: SharedCard | null = null;
let incomingSignatures: Signature[] = [];
let incomingTimer = 0;
let savedRecipientLocale: string | null = null;
if (sharedPage) {
  try { savedRecipientLocale = localStorage.getItem(RECIPIENT_LOCALE_KEY); } catch {}
}
let recipientLocale: RecipientLocale = sharedPage ? resolveRecipientLocale(savedRecipientLocale, navigator.languages ?? [navigator.language]) : 'en';
const rt = (en: string) => recipientText(recipientLocale, en);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const occName = (slug: string) => OCC[slug]?.name ?? cap(slug.replace(/-/g, ' '));

/* ------------------------------------------------------------------ icons */
// Line icons drawn for the preview (24px grid, 1.75 stroke). No emoji in the UI chrome.
const ICON: Record<string, string> = {
  replace: 'M5 8h13m-4-4 4 4-4 4M19 16H6m4-4-4 4 4 4',
  text: 'M5 6V4.5h14V6M12 4.5v15M9 19.5h6',
  sticker: 'M14 20.5H8.5a5 5 0 0 1-5-5v-7a5 5 0 0 1 5-5h7a5 5 0 0 1 5 5V14M14 20.5c0-3.6 2.9-6.5 6.5-6.5M14 20.5l6.5-6.5M9 10h.01M15 10h.01M9 14c1.5 1.3 3.5 1.3 5 0',
  photo: 'M4 5.5h16v13H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 9h.01',
  palette: 'M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.8-1 1.4-2-.5-1.2.3-2.5 1.7-2.5H17a3.5 3.5 0 0 0 3.5-3.5c0-5-3.8-9-8.5-9zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01',
  effects: 'M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8zM5.5 16l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z',
  motion: 'M3.5 12c2.5-6 5-6 8.5 0s6 6 8.5 0M3.5 17c2.5-4 5-4 8.5 0',
  music: 'M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  size: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M8 5v14M16 5v14',
  replay: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5',
  download: 'M12 4v11M7 10.5l5 5 5-5M5 19.5h14',
  send: 'M20.5 3.5L10 14M20.5 3.5L14 20.5l-4-6.5-6.5-4z',
  menu: 'M12 4.5v3M12 16.5v3M4.5 12h3M16.5 12h3M7 7l2 2M15 15l2 2M17 7l-2 2M9 15l-2 2',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  font: 'M3.5 18L8.5 6l5 12M5.5 14h6M16 11.5c.6-.9 1.6-1.5 2.7-1.5 1.5 0 2.3.9 2.3 2.4V18M21 14.5c-3.8 0-5.3.8-5.3 2 0 1 .7 1.6 1.8 1.6 1.6 0 3.5-1.2 3.5-3.6',
  drop: 'M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z',
  scale: 'M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7',
  style: 'M7 4.5h6a3.75 3.75 0 0 1 0 7.5H7zM7 12h7a4 4 0 0 1 0 8H7z',
  'layer-up': 'M12 3 3.5 7.25 12 11.5l8.5-4.25L12 3ZM3.5 11l8.5 4.25 8.5-4.25M12 21v-5m-3 2 3-3 3 3',
  'layer-down': 'M12 3 3.5 7.25 12 11.5l8.5-4.25L12 3ZM3.5 11l8.5 4.25 8.5-4.25M12 15v6m-3-3 3 3 3-3',
  layers: 'M12 3.5l8.5 4.5-8.5 4.5L3.5 8zM3.5 12.5l8.5 4.5 8.5-4.5M3.5 16.5l8.5 4.5 8.5-4.5',
  copy: 'M8.5 8.5h11v11h-11zM15.5 8.5V4.5h-11v11h4',
  trash: 'M4.5 7h15M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  rotate: 'M20 12a8 8 0 1 1-2.4-5.7M20 4v4.5h-4.5',
  opacity: 'M12 3.5a8.5 8.5 0 1 0 0 17zM12 3.5a8.5 8.5 0 0 1 0 17',
  flip: 'M12 3.5v17M8.5 7L3.5 17h5zM15.5 7l5 10h-5z',
  close: 'M6 6l12 12M18 6L6 18',
  chevron: 'M6 9l6 6 6-6',
  back: 'M19 12H5m6 6-6-6 6-6',
  plus: 'M12 5v14M5 12h14',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5l5 5',
  camera: 'M3.5 8.5h4l1.5-2.5h6l1.5 2.5h4v11h-17zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  gift: 'M4 9.5h16v4H4zM5.5 13.5V20h13v-6.5M12 9.5V20M12 9.5c-1.5-3.5-6-4-6-1.5 0 1.5 3 1.5 6 1.5zM12 9.5c1.5-3.5 6-4 6-1.5 0 1.5-3 1.5-6 1.5z',
  volume: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  mute: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5',
  share: 'M12 15V4M8 7.5l4-3.5 4 3.5M6 11.5H5v8.5h14v-8.5h-1',
  heart: 'M12 19.5s-7.5-4.6-7.5-9.6A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.5 2.2c0 5-7.5 9.6-7.5 9.6z',
  'folio-open': 'M6 18 18 6m-7 0h7v7',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
};
const ico = (n: string, s = 20) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

/* ------------------------------------------------------------------ assets */

/** Sticker paths are site-absolute in the engine; the preview serves them relative. */
const rel = (u: string) => (u.startsWith('/stickers/') || u.startsWith('/packs/') ? u.slice(1) : u);
function fixPaths(s: Scene): Scene {
  for (const el of s.elements) if (el.type === 'sticker' || el.type === 'image') el.src = rel(el.src);
  return s;
}
function sceneFonts(s: Scene) {
  return s.elements.filter((e): e is TextEl => e.type === 'text').map((e) => e.font);
}
async function prepare(s: Scene) {
  await Promise.all([loadAssets(s, assets), ensureFonts(sceneFonts(s), s.elements.filter((e): e is TextEl => e.type === 'text').map((e) => e.text).join(' ').slice(0, 80) || 'Aa')]);
}

/* ------------------------------------------------------------------ state */

interface Ov extends FormatPlacement {
  text?: string; font?: string; size?: number; color?: string; weight?: number; italic?: boolean; uppercase?: boolean;
  scale?: number; rot?: number; opacity?: number; flipX?: boolean; anim?: AnimSpec; align?: 'left' | 'center' | 'right'; letterSpacing?: number; lineHeight?: number;
  outline?: boolean; shadow?: boolean; mask?: string; src?: string;
  shape?: ShapeKind;
}
interface State {
  tpl: string;
  palette: string;
  format: FormatId;
  /** Reference layout for old and new objects; automatic fits are not persisted. */
  designFormat?: FormatId;
  duration: StudioSeconds;
  effects: EffectLayer[];
  camera: CameraMove;
  music: string;
  ov: Record<string, Ov>;
  removed: string[];
  extra: El[];
  order: string[];
  delivery: Delivery;
  /** The sender changed the delivery by hand, so a new template keeps it. */
  dlvSet?: boolean;
  /** Sender name shown on the envelope (optional). */
  from?: string;
  recipient?: string;
}
let S: State = fresh('birthday-pop3d-berry');
let selected: string | null = null;
const undoStack: string[] = [];
const redoStack: string[] = [];

function fresh(tplId: string): State {
  const t = TEMPLATE_BY_ID.get(tplId) ?? TEMPLATES[0];
  const occ = OCCASION_BY_SLUG.get(t.occasion)!;
  const base = buildScene(t, { ...tplText(t), lang: 'en', format: 'card' });
  const effects = structuredClone(base.effects ?? (base.effect && base.effect !== 'none' ? [{ kind: base.effect }] : []));
  return { tpl: t.id, palette: t.palette, format: 'card', duration: DEFAULT_SCENE_SECONDS, effects, camera: base.camera ?? 'none', music: occ.music, ov: {}, removed: [], extra: [], order: [], delivery: defaultDelivery(t.occasion) };
}
function tplText(t: Template) {
  const c = OCC[t.occasion];
  return { headline: c?.headlines[t.headlineIdx % c.headlines.length] ?? 'Hello!', subline: c?.sublines[t.sublineIdx % c.sublines.length] ?? '' };
}

let formatMeasure: CanvasRenderingContext2D | null | undefined;
function setPlacement(state: State, id: string, x: number, y: number) {
  const o = (state.ov[id] ??= {});
  placeInFormat(o, state.format, originFormat(state.format, state.designFormat, o), { x, y });
}

/** Build the scene for the current state in any format (positions are stored as fractions). */
function makeScene(st: State = S, format: FormatId = st.format): Scene {
  const t = TEMPLATE_BY_ID.get(st.tpl)!;
  const base = buildScene({ ...t, palette: st.palette }, { ...tplText(t), lang: 'en', format, recipient: st.recipient });
  const { w: W, h: H } = FORMATS[format];
  const k = Math.min(W, H) / 1000;
  const els: El[] = base.elements.filter((e) => !st.removed.includes(e.id));
  for (const x of st.extra) {
    const e = structuredClone(x) as El;
    e.w *= k; e.h *= k;
    if (e.type === 'text') e.size *= k;
    els.push(e);
  }
  for (const e of els) {
    const o = st.ov[e.id];
    if (!o) continue;
    const place = positionInFormat(o, format);
    if (place?.x != null) e.x = place.x * W;
    if (place?.y != null) e.y = place.y * H;
    if (o.scale != null) { e.w *= o.scale; e.h *= o.scale; if (e.type === 'text') e.size *= o.scale; }
    if (o.rot != null) e.rot = o.rot;
    if (o.opacity != null) e.opacity = o.opacity;
    if (o.flipX != null) e.flipX = o.flipX;
    if (o.anim) e.anim = { ...(e.anim ?? {}), ...o.anim };
    if (o.src && (e.type === 'sticker' || e.type === 'image')) e.src = o.src;
    if (o.mask && e.type === 'image') e.mask = o.mask as any;
    if (o.shape && e.type === 'shape') e.shape = o.shape;
    if (e.type === 'text') {
      if (o.text != null) e.text = o.text;
      if (o.font) e.font = o.font;
      if (o.size != null) e.size = o.size * k;
      if (o.color) e.color = o.color;
      if (o.weight != null) e.weight = o.weight;
      if (o.italic != null) e.italic = o.italic;
      if (o.uppercase != null) e.uppercase = o.uppercase;
      if (o.align) e.align = o.align;
      if (o.letterSpacing != null) e.letterSpacing = o.letterSpacing;
      if (o.lineHeight != null) e.lineHeight = o.lineHeight;
      if (o.outline != null) e.stroke = o.outline ? { color: contrastOf(e.color), width: Math.max(2, e.size * 0.07) } : undefined;
      if (o.shadow != null) e.shadow = o.shadow ? { color: 'rgba(20,16,30,0.38)', blur: e.size * 0.22, x: 0, y: e.size * 0.07 } : undefined;
    }
  }
  // Extra elements carry fractional positions in ov; default to centre.
  const extraIds = new Set(st.extra.map(e => e.id));
  for (const e of els) {
    const o = st.ov[e.id], place = positionInFormat(o, format);
    if (extraIds.has(e.id) && place?.x == null) { e.x = W / 2; e.y = H / 2; }
    const origin = originFormat(st.format, st.designFormat, o);
    // Template-owned decoration and framing can intentionally bleed. Fit
    // the added objects, manual geometry, and essential template content.
    if (origin !== format && (extraIds.has(e.id) || e.type === 'text' || e.type === 'image'
      || o?.x != null || o?.y != null || o?.scale != null || o?.rot != null)) {
      if (formatMeasure === undefined) formatMeasure = document.createElement('canvas').getContext('2d');
      adaptRestingElement(e, origin, format, formatMeasure, Boolean(o?.placements?.[format]));
    }
  }
  if (st.order.length) els.sort((a, b) => idx(st.order, a.id) - idx(st.order, b.id));
  base.elements = els;
  const availableAnchors = new Set(els.map((el) => el.id));
  base.effects = st.effects.map((effect) => {
    if (effect.plane !== 'after' || availableAnchors.has(effect.after ?? '')) return effect;
    const { after, ...placed } = effect;
    return { ...placed, plane: 'front' };
  });
  delete base.effect;
  base.duration = st.duration;
  base.camera = st.camera;
  base.music = st.music || undefined;
  return fixPaths(base);
}
const idx = (arr: string[], id: string) => { const i = arr.indexOf(id); return i < 0 ? 1e6 : i; };
function contrastOf(c: string) {
  const h = toHex(c);
  const n = parseInt(h.slice(1), 16);
  const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.6 ? '#1c1726' : '#ffffff';
}
function toHex(c: string) {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  const x = document.createElement('canvas').getContext('2d')!;
  x.fillStyle = c;
  const v = x.fillStyle as string;
  return /^#[0-9a-f]{6}$/i.test(v) ? v : '#222222';
}

function commit() {
  undoStack.push(JSON.stringify(S));
  if (undoStack.length > 80) undoStack.shift();
  redoStack.length = 0;
}
function save() {
  // Object URLs are session-only. Persist bundled replacements, but never
  // leave a dead photo override hiding the original template artwork on reload.
  const ov = Object.fromEntries(Object.entries(S.ov).map(([id, o]) => [id, o.src?.startsWith('blob:') ? { ...o, src: undefined } : o]));
  try { localStorage.setItem('yw-draft2', JSON.stringify({ S: { ...S, ov, extra: S.extra.filter((e) => !(e.type === 'image' && e.src.startsWith('blob:'))) } })); } catch {}
}
function restore() {
  try {
    const j = JSON.parse(localStorage.getItem('yw-draft2') || 'null');
    if (j?.S && TEMPLATE_BY_ID.has(j.S.tpl)) { S = { ...fresh(j.S.tpl), ...j.S, duration: studioSeconds(j.S.duration) }; S.delivery = normDelivery(S.delivery, TEMPLATE_BY_ID.get(S.tpl)!.occasion); }
  } catch {}
}

/* ------------------------------------------------------------- renderers */

let scene = makeScene();
async function refresh() {
  scene = makeScene();
  await prepare(scene);
  editorStart = editorStart || performance.now();
  drawEditor();
  renderChrome();
  save();
}

function fitCanvas(cv: HTMLCanvasElement, s: Scene, maxW: number, maxH: number, maxDpr = 2) {
  const dpr = Math.min(devicePixelRatio || 1, maxDpr);
  const scale = Math.min(maxW / s.w, maxH / s.h);
  const cw = Math.max(1, Math.round(s.w * scale)), ch = Math.max(1, Math.round(s.h * scale));
  cv.style.width = cw + 'px';
  cv.style.height = ch + 'px';
  if (cv.width !== Math.round(cw * dpr)) cv.width = Math.round(cw * dpr);
  if (cv.height !== Math.round(ch * dpr)) cv.height = Math.round(ch * dpr);
  return cv.width / s.w;
}

/* Browsing is poster-only. At rest, one reusable canvas animates the
 * focused/hovered card or the card nearest the middle of the viewport. */
const visibleThumbs = new Set<HTMLElement>();
const thumbMotion = matchMedia('(prefers-reduced-motion: reduce)');
const thumbTouch = matchMedia('(pointer: coarse)');
const thumbCanvas = document.createElement('canvas');
thumbCanvas.className = 'folio-preview';
thumbCanvas.setAttribute('aria-hidden', 'true');
let thumbPaused = false;
let thumbTarget: HTMLElement | null = null;
let thumbHover: HTMLElement | null = null;
let thumbEpoch = 0;
let thumbTick = 0;
let thumbScrollTimer = 0;

function stopThumb() {
  thumbEpoch++;
  thumbTarget = null;
  if (thumbTick) clearTimeout(thumbTick);
  thumbTick = 0;
  thumbCanvas.remove();
}

function reconcileThumbs() {
  if (thumbMotion.matches || thumbPaused || document.hidden || thumbScrollTimer) { stopThumb(); return; }
  const focused = document.activeElement?.closest<HTMLElement>('[data-use]');
  let best: HTMLElement | null = null, distance = Infinity;
  for (const candidate of visibleThumbs) {
    if (!candidate.isConnected) continue;
    if (candidate === focused || candidate === thumbHover) { best = candidate; break; }
    const box = candidate.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const score = Math.hypot((box.top + box.height / 2 - innerHeight / 2), (box.left + box.width / 2 - innerWidth / 2) * .22);
    if (score < distance) { distance = score; best = candidate; }
  }
  if (best === thumbTarget) return;
  stopThumb();
  if (!best) return;
  thumbTarget = best;
  const plate = $('.tile-plate', best);
  const template = TEMPLATE_BY_ID.get(best.dataset.use!);
  if (!plate || !template) return;
  const epoch = thumbEpoch;
  const recipient = best.dataset.matchFor;
  const copy = tplText(template);
  if (recipient) copy.subline = recipientDedication(recipient) ?? copy.subline;
  const scene = fixPaths(buildScene(template, { ...copy, recipient, lang: 'en', format: 'card' }));
  void prepare(scene).then(() => {
    if (epoch !== thumbEpoch || !plate.isConnected || thumbScrollTimer || document.hidden) return;
    const w = Math.min(thumbTouch.matches ? 220 : 300, Math.round(plate.clientWidth * Math.min(devicePixelRatio || 1, 1.3)));
    if (w < 4) return;
    thumbCanvas.width = w;
    thumbCanvas.height = Math.round(w * scene.h / scene.w);
    const ctx = thumbCanvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    const start = performance.now(), duration = scene.duration ?? 8;
    const draw = () => {
      thumbTick = 0;
      if (epoch !== thumbEpoch || !plate.isConnected || thumbScrollTimer || document.hidden) return;
      const t = (performance.now() - start) / 1000;
      if (t > duration + .45) { thumbCanvas.remove(); return; }
      renderScene(ctx, scene, { t: Math.min(duration, t + .12), scale: w / scene.w, assets });
      if (thumbCanvas.parentElement !== plate) plate.append(thumbCanvas);
      thumbTick = window.setTimeout(draw, thumbTouch.matches ? 100 : 72);
    };
    draw();
  }).catch(() => { /* Keep the poster if the animated scene cannot load. */ });
}

function waitForThumbScroll() {
  if (!thumbScrollTimer) stopThumb();
  else clearTimeout(thumbScrollTimer);
  thumbScrollTimer = window.setTimeout(() => {
    thumbScrollTimer = 0;
    reconcileThumbs();
  }, 240);
}
// Capture both page scrolling and the Studio's horizontal strip. No layout or
// drawing work happens in the scroll listener.
document.addEventListener('scroll', waitForThumbScroll, { capture: true, passive: true });
window.addEventListener('resize', waitForThumbScroll, { passive: true });
document.addEventListener('focusin', reconcileThumbs);
const activeThumbIO = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const tile = entry.target as HTMLElement;
    if (tile.isConnected && entry.intersectionRatio >= .60) visibleThumbs.add(tile);
    else visibleThumbs.delete(tile);
  }
  if (!thumbScrollTimer) reconcileThumbs();
}, { threshold: .60 });

function syncThumbControls() {
  $$<HTMLButtonElement>('[data-thumb-motion]').forEach((button) => {
    const target = $(`#${button.getAttribute('aria-controls')}`);
    button.hidden = thumbMotion.matches || !target.querySelector(target.id === 'home-tiles' ? '.tile' : '.tile-premium');
    button.setAttribute('aria-pressed', String(thumbPaused));
    button.title = thumbPaused ? 'Play animated previews' : 'Pause animated previews';
    button.setAttribute('aria-label', button.title);
    button.innerHTML = ico(thumbPaused ? 'play' : 'pause', 16);
  });
}
document.addEventListener('visibilitychange', reconcileThumbs);
thumbMotion.addEventListener('change', () => { syncThumbControls(); reconcileThumbs(); });
$$<HTMLButtonElement>('[data-thumb-motion]').forEach((button) => {
  button.addEventListener('click', () => { thumbPaused = !thumbPaused; syncThumbControls(); reconcileThumbs(); });
});

function premiumFirst(list: Template[]): Template[] {
  return [...list.filter((t) => t.premium), ...list.filter((t) => !t.premium)];
}

function tileHTML(t: Template, catalog = false) {
  const name = esc(premiumTitle(t) ?? LAYOUT_NAME[t.layout]);
  const match = catalog ? homeRecipient : '';
  const poster = match && t.premium && RECIPIENT_POSTERS[t.occasion]?.split(' ').includes(match) ? `--${match}` : '';
  const card = `<span class="tile-plate"><img src="/thumbs/${t.id}${poster}.webp" width="300" height="420" alt="" loading="lazy" decoding="async"></span>`;
  const body = catalog
    ? `<span class="folio-mat">${card}</span><span class="folio-meta"><span><strong>${name}</strong><small>${layoutDetail(t)}</small></span><i aria-hidden="true">${ico('folio-open', 16)}</i></span>`
    : card + '<span>' + name + '</span>';
  return `<button class="tile${catalog ? ' folio' : ''}${t.premium ? ' tile-premium' : ''}" data-use="${t.id}"${match ? ` data-match-for="${match}"` : ''} aria-label="${name} ${esc(occName(t.occasion))} card template">${body}</button>`;
}
function mountTiles(root: HTMLElement, list: Template[], catalog = false) {
  for (const tile of $$<HTMLElement>('.tile', root)) {
    activeThumbIO.unobserve(tile);
    visibleThumbs.delete(tile);
    if (thumbHover === tile) thumbHover = null;
  }
  if (thumbTarget && root.contains(thumbTarget)) stopThumb();
  root.innerHTML = list.map((t) => tileHTML(t, catalog)).join('');
  for (const tile of $$<HTMLElement>(catalog ? '.tile' : '.tile-premium', root)) {
    activeThumbIO.observe(tile);
    tile.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      thumbHover = tile;
      reconcileThumbs();
    });
    tile.addEventListener('pointerleave', () => {
      if (thumbHover !== tile) return;
      thumbHover = null;
      reconcileThumbs();
    });
  }
  syncThumbControls();
}

/* -------------------------------------------------------------- home view */

let homeOcc = 'birthday';
let homeRecipient = '';
let homeStyle: (typeof COLLECTIONS)[number]['id'] = 'all';
const FEATURED = ['birthday', 'good-morning', 'good-night', 'anniversary', 'wedding', 'new-baby', 'thank-you', 'christmas', 'new-year', 'valentines-day', 'diwali', 'eid-al-fitr', 'lunar-new-year', 'mothers-day', 'graduation', 'get-well', 'sympathy', 'congratulations'];

function renderHome() {
  $<HTMLSelectElement>('#match-occasion').value = homeOcc;
  const recipients = $<HTMLSelectElement>('#match-recipient');
  recipients.value = homeRecipient;
  recipients.closest('label')?.toggleAttribute('data-matched', Boolean(homeRecipient));
  const label = MATCH_RECIPIENTS.find(([id]) => id === homeRecipient)?.[1];
  $('#occ-title').textContent = label ? `${occName(homeOcc)} cards for ${label}` : `Free ${occName(homeOcc).toLowerCase()} card templates`;
  renderCatalogStyles();
  const c = OCC[homeOcc];
  $('#write-title').textContent = `What to write in a ${occName(homeOcc).toLowerCase()} card`;
  $('#write-intro').textContent = c?.intro ?? '';
  $('#write-list').innerHTML = (c?.messages ?? []).slice(0, 6).map((m, i) => `<li><p>${esc(m.t)}</p><div><span class="tone">${esc(cap(m.tone))}</span><button class="link" data-copy="${i}">Copy</button><button class="link" data-usemsg="${i}">Use in a card</button></div></li>`).join('');
}

function renderCatalogStyles() {
  const designs = premiumFirst(templatesFor(homeOcc));
  const usable = COLLECTIONS.filter((style) => designs.some(style.match));
  const active = usable.find((style) => style.id === homeStyle) ?? COLLECTIONS[0];
  homeStyle = active.id;
  const filtered = designs.filter(active.match);
  const filter = $<HTMLSelectElement>('#style-chips');
  filter.replaceChildren(...usable.map(({ id, label }) => new Option(id === 'all' ? 'Style: Any' : label, id)));
  filter.value = homeStyle;
  filter.closest('label')?.toggleAttribute('data-matched', homeStyle !== 'all');
  $('#occ-count').textContent = `${filtered.length} ${filtered.length === 1 ? 'design' : 'designs'} · Every card is editable`;
  mountTiles($('#home-tiles'), filtered, true);
  const route = $<HTMLAnchorElement>('#occasion-collection');
  route.href = '/cards/' + encodeURIComponent(homeOcc) + '/';
  route.textContent = occName(homeOcc) + ' collection';
}

function bindHomeMatch() {
  const scope = $<HTMLSelectElement>('#match-occasion');
  const recipient = $<HTMLSelectElement>('#match-recipient');
  const style = $<HTMLSelectElement>('#style-chips');
  const words = $<HTMLInputElement>('#match-words');
  const list = FEATURED.filter((s) => OCCASION_BY_SLUG.has(s)).concat(OCCASIONS.map((o) => o.slug).filter((s) => !FEATURED.includes(s)));
  scope.replaceChildren(...list.map((id) => new Option(occName(id), id)));
  recipient.append(...MATCH_RECIPIENTS.map(([id, label]) => new Option(label, id)));
  $('#match-browse').textContent = `Browse ${list.length} occasions`;
  const clearMatchFeedback = () => {
    $('#match-hint').textContent = 'Your words stay on this device.';
    $('#match-status').textContent = '';
  };
  scope.addEventListener('change', () => { homeOcc = scope.value; renderHome(); clearMatchFeedback(); });
  recipient.addEventListener('change', () => { homeRecipient = recipient.value; renderHome(); clearMatchFeedback(); });
  style.addEventListener('change', () => {
    homeStyle = COLLECTIONS.find(({ id }) => id === style.value)?.id ?? 'all';
    renderCatalogStyles();
    clearMatchFeedback();
  });
  $('#match-query').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!words.value.trim()) { words.focus(); return; }
    const match = matchHomeBrief(words.value);
    const occasion = match.occasion && OCCASION_BY_SLUG.has(match.occasion) ? match.occasion : undefined;
    if (occasion) homeOcc = occasion;
    homeRecipient = match.recipient ?? '';
    const requestedStyle = COLLECTIONS.find(({ id }) => id === match.style);
    homeStyle = requestedStyle?.id ?? 'all';
    renderHome();

    const matchedRecipient = MATCH_RECIPIENTS.find(([id]) => id === match.recipient)?.[1];
    const matched = [
      occasion && `occasion: ${occName(occasion)}`,
      matchedRecipient && `recipient: ${matchedRecipient}`,
      requestedStyle && homeStyle === requestedStyle.id && `style: ${requestedStyle.label}`,
    ].filter(Boolean);
    const summary = matched.length ? `Matched ${matched.join(' · ')}.` : 'No specific match found.';
    const kept = occasion ? '' : ` Kept occasion: ${occName(homeOcc)}.`;
    const unavailable = requestedStyle && homeStyle !== requestedStyle.id
      ? ` ${requestedStyle.label} is unavailable for this occasion.` : '';
    const feedback = summary + kept + unavailable;
    $('#match-status').textContent = feedback;
    $('#match-hint').textContent = feedback;
  });
  $('#match-reset').addEventListener('click', () => {
    words.value = '';
    homeOcc = 'birthday'; homeRecipient = ''; homeStyle = 'all';
    renderHome();
    $('#match-hint').textContent = 'Your words stay on this device.';
    $('#match-status').textContent = 'Match cleared.';
    words.focus({ preventScroll: true });
  });
}

/**
 * Model the old three-cover orbit with picture links. Only the link wrappers
 * transform; artwork never repaints in a canvas while the page is scrolling.
 */
function startHeroOrbit() {
  const deck = $<HTMLUListElement>('#hero-rail');
  if (!deck || deck.children.length !== 3) return;
  const cards = $$<HTMLLIElement>('.hero-slide', deck);
  const links = $$<HTMLAnchorElement>('.hero-link', deck);
  const status = $('#hero-rail-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, start = 0, range = 1, offset = 0, last = NaN;
  let raf = 0, visible = true, releaseTap = 0, wheelTimer = 0, suppressClickUntil = 0;
  let wheelOrigin: number | undefined;
  let press: { id: number; x: number; y: number; from: number; axis?: 'horizontal' | 'vertical' } | null = null;
  function measure() {
    const r = deck.getBoundingClientRect();
    if (!r.width || !r.height) return;
    width = r.width;
    height = r.height;
    start = Math.max(0, r.top + scrollY - innerHeight * .57);
    range = Math.max(175, Math.min(innerHeight * .46, height * .96));
    last = NaN; queue();
  }
  function scrollPhase() { return reduced.matches ? 0 : clampOrbit(2 * (scrollY - start) / range); }
  const phase = () => clampOrbit(offset + scrollPhase());
  function draw() {
    raf = 0;
    if (!visible || document.hidden || !width || view !== 'home' || releaseTap || (press && !press.axis)) return;
    const current = reduced.matches ? Math.round(phase()) : phase();
    if (last === current) return;
    last = current;
    for (const [i, card] of cards.entries()) {
      const angle = (i - current) * 2 * Math.PI / 3;
      const depth = (.5 + Math.cos(angle) * .5), x = Math.sin(angle);
      // Lift the back cover clear when it crosses the centre.
      const y = Math.abs(x) * height * .061 - Math.pow(1 - depth, 3) * height * .24;
      const tilt = reduced.matches ? 0 : x;
      card.style.transform = `translate(-50%,-50%) translate3d(${x * width * .319}px,${y}px,${(depth - 1) * 88}px) rotateY(${-tilt * 17}deg) rotateZ(${tilt * 7}deg) scale(${.75 + depth * .25})`;
      card.style.zIndex = String(1 + Math.round(depth * 100));
    }
  }
  function queue() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw);
  }
  function choose(target: number, announce = false) {
    offset = target - scrollPhase();
    queue();
    if (announce) status.textContent = `Design ${target + 1} of ${links.length}. ${links[target].getAttribute('aria-label') ?? ''}.`;
  }
  deck.addEventListener('keydown', (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    ev.preventDefault();
    const focusIndex = links.indexOf(ev.target as HTMLAnchorElement);
    const base = focusIndex === -1 ? Math.round(phase()) : focusIndex;
    const target = clampOrbit(base + (ev.key === 'ArrowLeft' ? -1 : 1));
    choose(target, true);
    links[target].focus({ preventScroll: true });
  });
  deck.addEventListener('focusin', (ev) => {
    const link = ev.target as HTMLAnchorElement, index = links.indexOf(link);
    if (index >= 0 && link.matches(':focus-visible')) choose(index);
  });

  // Hold still while pressing a native anchor. Capture only once a movement
  // is clearly horizontal, so a tap and native vertical panning stay intact.
  deck.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || ev.button !== 0 || press) return;
    clearTimeout(releaseTap);
    clearTimeout(wheelTimer);
    wheelOrigin = undefined;
    suppressClickUntil = 0;
    press = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, from: Number.isFinite(last) ? last : phase() };
  }, { passive: true });
  window.addEventListener('pointermove', (ev) => {
    if (press?.id !== ev.pointerId) return;
    const dx = ev.clientX - press.x, dy = ev.clientY - press.y;
    if (!press.axis) {
      press.axis = orbitIntent(dx, dy);
      if (press.axis === 'horizontal') {
        deck.setPointerCapture(ev.pointerId);
        deck.classList.add('is-dragging');
      }
    }
    if (press.axis === 'horizontal') choose(orbitDragPhase(press.from, dx, width));
  }, { passive: true });
  const finishPress = (ev: PointerEvent) => {
    if (press?.id !== ev.pointerId) return;
    const { axis, from, x } = press;
    press = null;
    deck.classList.remove('is-dragging');
    if (axis === 'horizontal') {
      if (ev.type === 'pointerup') {
        suppressClickUntil = performance.now() + 420;
        choose(Math.round(orbitDragPhase(from, ev.clientX - x, width)), true);
      } else choose(Math.round(from));
    } else if (ev.type === 'pointerup' && !axis) {
      // Address-bar and viewport changes must not move the link under a tap.
      releaseTap = window.setTimeout(() => { releaseTap = 0; queue(); }, 90);
    } else queue();
  };
  window.addEventListener('pointerup', finishPress, { passive: true });
  window.addEventListener('pointercancel', finishPress, { passive: true });
  // When a finger begins on a link, its implicit capture is transferred
  // to the deck. Ignore the resulting bubbling event from that link.
  deck.addEventListener('lostpointercapture', (ev) => {
    if (ev.target === deck) finishPress(ev);
  }, { passive: true });
  deck.addEventListener('click', (ev) => {
    // Keyboard / AT activation never gets suppressed.
    if (!ev.detail || performance.now() > suppressClickUntil) return;
    suppressClickUntil = 0;
    ev.preventDefault();
    ev.stopPropagation();
  }, { capture: true });
  deck.addEventListener('dragstart', (ev) => ev.preventDefault());

  deck.addEventListener('wheel', (ev) => {
    // Ctrl+wheel includes trackpad pinch; leave browser zoom untouched.
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented || press || !ev.cancelable) return;
    const mode = ev.deltaMode;
    const current = phase(), next = orbitWheelPhase(current, orbitWheelDelta(ev.deltaX, ev.deltaY, mode, innerHeight));
    // At either end, stop consuming deltas so the page scrolls normally.
    if (next === current) return;
    ev.preventDefault();
    clearTimeout(wheelTimer);
    wheelOrigin ??= current;
    choose(next);
    wheelTimer = window.setTimeout(() => {
      const origin = wheelOrigin;
      wheelOrigin = undefined;
      if (origin !== undefined) choose(settleOrbitWheel(origin, phase()));
    }, 140);
  }, { passive: false });
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', measure, { passive: true });
  reduced.addEventListener('change', () => { clearTimeout(wheelTimer); wheelOrigin = undefined; offset = 0; last = NaN; queue(); });
  document.addEventListener('visibilitychange', queue);
  new ResizeObserver(measure).observe(deck);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) measure(); }).observe(deck);
  measure();
}

/* ------------------------------------------------------------ studio view */

let editorStart = 0;
let editorFrame = 0;
let editorLastPaint = -Infinity;
let editorLastTimecode = -Infinity;
let editorScale = 0;
let previewDimensions = '';
let playing = !reduced;
let scrubT: number | null = null;
let scrubbing = false;
let tool: string | null = null;
type Replacement = { id: string; kind: 'image' | 'sticker'; template: string; previous: string };
let replacement: Replacement | null = null;
let hudKind: string | null = null;
let inlineId: string | null = null;
const DUR = () => sceneSeconds(scene.duration);
const isDesk = () => innerWidth >= 900;
/** The tool panel or object panel that is open as a bottom sheet, if any. */
function openSheet(): HTMLElement | null {
  const hud = $('#hud');
  if (!hud.hidden) return hud;
  return tool ? $('#pop') : null;
}
function syncSheet() {
  $('.studio').classList.toggle('sheet-open', !!openSheet());
  drawEditor();
}

function layoutEditor(cv: HTMLCanvasElement) {
  const stage = $('#ed-stage').getBoundingClientRect();
  const wrap = $('#ed-wrap');
  // The dock scrolls internally on short phones: reserve a real artwork
  // rectangle instead of applying a minimum canvas height that overlaps it.
  const sh = openSheet();
  const desk = isDesk();
  const viewport = window.visualViewport;
  const viewportTop = viewport?.offsetTop ?? 0;
  const viewportBottom = viewportTop + (viewport?.height ?? innerHeight);
  const top = Math.max(8, viewportTop - stage.top + 8);
  const logicalBottom = sh ? sh.offsetTop - 12 : stage.height - (desk ? 56 : 78);
  const bottom = Math.min(logicalBottom, viewportBottom - stage.top - 8);
  const w = stage.width - (desk ? 200 : 24);
  const h = Math.max(12, bottom - top);
  const dy = top + h / 2 - stage.height / 2;
  const offset = `0 ${Math.round(dy)}px`;
  if (wrap.style.translate !== offset) wrap.style.translate = offset;
  editorScale = fitCanvas(cv, scene, Math.max(12, w), h, desk ? 1.65 : 1.35);
  previewDimensions = `${scene.w}:${scene.h}`;
}
function drawEditor(reflow = true) {
  const cv = $<HTMLCanvasElement>('#ed-cv');
  if (!cv || view !== 'editor' || document.hidden) return;
  const needsLayout = reflow || !editorScale || previewDimensions !== `${scene.w}:${scene.h}`;
  if (needsLayout) layoutEditor(cv);
  const now = performance.now();
  const t = playing ? Math.min(DUR(), (now - editorStart) / 1000) : scrubT ?? Infinity;
  renderScene(cv.getContext('2d')!, scene, { t, scale: editorScale, assets, stillLayeredEffects: !playing && scrubT == null });
  if (reflow || now - editorLastTimecode >= 120) {
    editorLastTimecode = now;
    updateScrub(t);
  }
  if (needsLayout) placeOverlay();
}
function scheduleEditor() {
  if (!editorFrame && view === 'editor' && !document.hidden && playing) editorFrame = requestAnimationFrame(editorLoop);
}
function editorLoop(now: number) {
  editorFrame = 0;
  if (view !== 'editor' || document.hidden || !playing) return;
  const elapsed = (now - editorStart) / 1000;
  if (elapsed >= DUR()) {
    playing = false;
    scrubT = DUR();
    if (timelineSound) stopMusic();
    syncPlaybackButton();
    drawEditor();
    return;
  }
  // Export uses its own full-quality renderer. The live view does less work.
  if (now - editorLastPaint >= 1_000 / (isDesk() ? 40 : 24) - 2) {
    editorLastPaint = now;
    drawEditor(false);
  }
  scheduleEditor();
}
function updateScrub(t: number) {
  if (scrubbing) return;
  const d = DUR();
  const v = Math.min(t, d);
  $<HTMLInputElement>('#scrub').value = String(Math.round((v / d) * 1000));
  $('#scrub').setAttribute('aria-valuetext', `${v.toFixed(1)} of ${d} seconds`);
  $('#tcode').textContent = `${(Number.isFinite(t) ? Math.min(t, d) : d).toFixed(1)}s`;
}

const cur = () => scene.elements.find((e) => e.id === selected) ?? null;
const cssK = () => parseFloat($<HTMLCanvasElement>('#ed-cv').style.width) / scene.w;

function hit(px: number, py: number): El | null {
  for (let i = scene.elements.length - 1; i >= 0; i--) {
    const e = scene.elements[i];
    if (e.id === 'disc' || e.id === 'burst') continue;
    const a = (-(e.rot ?? 0) * Math.PI) / 180;
    const dx = px - e.x, dy = py - e.y;
    const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(lx) <= e.w / 2 + 12 && Math.abs(ly) <= e.h / 2 + 12) return e;
  }
  return null;
}

function syncQuickActions(el: El | null | undefined) {
  const bar = $('#selected-actions');
  bar.hidden = !el;
  $('.studio').classList.toggle('has-selection', Boolean(el));
  if (!el) return;
  const replace = $('[data-act=replace-object]', bar);
  const labelText = el.type === 'text' ? 'Edit text' : 'Replace';
  if (replace.textContent?.trim() !== labelText) replace.innerHTML = ico(el.type === 'text' ? 'edit' : 'replace', 16) + labelText;
  const layerIndex = scene.elements.indexOf(el);
  $('[data-act=layer-back]', bar).setAttribute('aria-disabled', String(layerIndex <= 0));
  $('[data-act=layer-front]', bar).setAttribute('aria-disabled', String(layerIndex >= scene.elements.length - 1));
  const position = $('#layer-position');
  const label = `Layer ${layerIndex + 1} of ${scene.elements.length}. Back to front.`;
  if (position.textContent !== label) position.textContent = label;
}
function placeOverlay() {
  const sel = $('#sel');
  const el = cur();
  syncQuickActions(inlineId ? undefined : el);
  if (!el || inlineId) { sel.hidden = true; return; }
  const k = cssK();
  sel.hidden = false;
  sel.style.width = `${el.w * k + 18}px`;
  sel.style.height = `${el.h * k + 18}px`;
  sel.style.transform = `translate(${el.x * k}px,${el.y * k}px) translate(-50%,-50%) rotate(${el.rot ?? 0}deg)`;
  sel.dataset.kind = el.type;
}

function select(id: string | null) {
  if (id !== selected) { closeHud(); if (replacement && id !== replacement.id) setTool(null); }
  selected = id;
  placeOverlay();
  $('#st-hint').hidden = !!id || undoStack.length > 2;
}

function bindStage() {
  const ov = $('#ov');
  const toScene = (ev: { clientX: number; clientY: number }) => {
    const r = $('#ed-cv').getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * scene.w, y: ((ev.clientY - r.top) / r.height) * scene.h };
  };
  let drag: { id: string; ox: number; oy: number; moved: boolean; held: boolean; sx: number; sy: number; pid: number } | null = null;
  let lp = 0;
  ov.addEventListener('pointerdown', (ev) => {
    if (ev.button === 2) return;
    if (inlineId) endInline();
    closeRadial();
    const p = toScene(ev);
    const e = hit(p.x, p.y);
    if (!e) { select(null); return; }
    select(e.id);
    drag = { id: e.id, ox: p.x - e.x, oy: p.y - e.y, moved: false, held: false, sx: ev.clientX, sy: ev.clientY, pid: ev.pointerId };
    ov.setPointerCapture(ev.pointerId);
    commit();
    clearTimeout(lp);
    lp = window.setTimeout(() => {
      if (drag && !drag.moved) drag.held = true;
    }, 430);
  });
  ov.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 6) return;
    drag.moved = true;
    clearTimeout(lp);
    const p = toScene(ev);
    const e = scene.elements.find((x) => x.id === drag!.id);
    if (!e) return;
    e.x = Math.max(0, Math.min(scene.w, p.x - drag.ox));
    e.y = Math.max(0, Math.min(scene.h, p.y - drag.oy));
    setPlacement(S, e.id, e.x / scene.w, e.y / scene.h);
    if (!playing) drawEditor(); else placeOverlay();
    if (hudKind) positionHud();
  });
  const end = (ev: PointerEvent) => {
    if (!drag || drag.pid !== ev.pointerId) return;
    clearTimeout(lp);
    const d = drag;
    drag = null;
    if (!d.moved) undoStack.pop();
    if (d.moved) save();
    if (ev.type === 'pointerup' && d.held && !d.moved) {
      // Wait until this touch has finished dispatching its compatibility click.
      // The initiating gesture can never click a newly mounted menu item.
      requestAnimationFrame(() => {
        if (view === 'editor' && selected === d.id && !rad) openRadial(d.sx, d.sy);
      });
    }
    renderChrome();
  };
  ov.addEventListener('pointerup', end);
  ov.addEventListener('pointercancel', end);
  ov.addEventListener('lostpointercapture', end);
  ov.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    if (rad || drag) return;
    const p = toScene(ev);
    const e = hit(p.x, p.y);
    if (!e) return;
    select(e.id);
    openRadial(ev.clientX, ev.clientY);
  });
  ov.addEventListener('dblclick', (ev) => {
    const p = toScene(ev);
    const e = hit(p.x, p.y);
    if (e?.type === 'text') { closeRadial(); startInline(e.id); }
  });

  // Handles: scale (corner), rotate (top stem), dial (radial menu).
  const sel = $('#sel');
  let g: { mode: 'scale' | 'rot'; cx: number; cy: number; d0: number; s0: number } | null = null;
  sel.addEventListener('pointerdown', (ev) => {
    const h = (ev.target as HTMLElement).closest('[data-h]') as HTMLElement | null;
    if (!h) return;
    ev.stopPropagation();
    if (h.dataset.h === 'menu') return; // a normal button click, never pointerdown
    ev.preventDefault();
    const el = cur();
    if (!el) return;
    const r = $('#ed-cv').getBoundingClientRect();
    const k = r.width / scene.w;
    const cx = r.left + el.x * k, cy = r.top + el.y * k;
    commit();
    g = { mode: h.dataset.h === 'rot' ? 'rot' : 'scale', cx, cy, d0: Math.hypot(ev.clientX - cx, ev.clientY - cy) || 1, s0: S.ov[el.id]?.scale ?? 1 };
    h.setPointerCapture(ev.pointerId);
  });
  sel.addEventListener('pointermove', (ev) => {
    if (!g || !selected) return;
    const o = (S.ov[selected] ??= {});
    if (g.mode === 'scale') o.scale = Math.max(0.2, Math.min(5, g.s0 * (Math.hypot(ev.clientX - g.cx, ev.clientY - g.cy) / g.d0)));
    else {
      let a = (Math.atan2(ev.clientY - g.cy, ev.clientX - g.cx) * 180) / Math.PI + 90;
      if (a > 180) a -= 360;
      for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(a - s) < 4) a = s;
      o.rot = Math.round(a);
    }
    quick();
  });
  const gEnd = () => { if (g) { g = null; save(); renderChrome(); } };
  sel.addEventListener('pointerup', gEnd);
  sel.addEventListener('pointercancel', gEnd);
  sel.addEventListener('click', (ev) => {
    const h = (ev.target as HTMLElement).closest('[data-h=menu]') as HTMLElement | null;
    if (!h) return;
    ev.stopPropagation();
    if (rad) { closeRadial(); return; }
    const r = h.getBoundingClientRect();
    openRadial(r.left + r.width / 2, r.top + r.height / 2, ev.detail === 0);
  });
}

/* --------------------------------------------------------- radial menu */

type RItem = { id: string; label: string; icon: string };
let rad: { items: RItem[] } | null = null;
function radialItems(el: El): RItem[] {
  const tail: RItem[] = [{ id: 'motion', label: 'Animation', icon: 'motion' }, { id: 'layers', label: 'Layer order', icon: 'layers' }, { id: 'dup', label: 'Duplicate', icon: 'copy' }];
  if (el.type === 'text') return [{ id: 'edit', label: 'Edit text', icon: 'edit' }, { id: 'font', label: 'Font', icon: 'font' }, { id: 'color', label: 'Color', icon: 'drop' }, { id: 'size', label: 'Size', icon: 'scale' }, { id: 'style', label: 'Style', icon: 'style' }, ...tail];
  const base: RItem[] = [{ id: 'size', label: 'Size', icon: 'scale' }, { id: 'rotate', label: 'Rotate', icon: 'rotate' }, { id: 'opacity', label: 'Opacity', icon: 'opacity' }];
  if (el.type !== 'shape') base.push({ id: 'flip', label: 'Mirror', icon: 'flip' });
  if (el.type === 'image') base.push({ id: 'mask', label: 'Shape', icon: 'photo' });
  return [...base, ...tail];
}
function openRadial(x: number, y: number, keyboard = false) {
  const el = cur();
  if (!el) return;
  closeHud();
  const margin = 136;
  const cx = Math.max(margin, Math.min(innerWidth - margin, x));
  const cy = Math.max(margin, Math.min(innerHeight - margin, y));
  const items = radialItems(el);
  const session = { items };
  rad = session;
  const box = $('#radial');
  box.style.left = `${cx}px`;
  box.style.top = `${cy}px`;
  box.innerHTML = `<button type="button" class="r-hub" role="menuitem" aria-label="Close options"><span id="r-label">Options</span></button>` + items.map((it, i) => {
    const a = -90 + (360 / items.length) * i;
    return `<button type="button" class="r-item" role="menuitem" data-r="${i}" style="--a:${a}deg;--i:${i}" aria-label="${it.label}">${ico(it.icon, 22)}</button>`;
  }).join('');
  box.hidden = false;
  $('[data-h=menu]').setAttribute('aria-expanded','true');
  box.setAttribute('aria-label', `Options for ${el.type}`);
  requestAnimationFrame(() => { if (rad === session) box.classList.add('on'); });
  setTimeout(() => { if (rad === session) box.classList.add('ready'); }, 380);
  if (keyboard) $<HTMLButtonElement>('.r-item', box)?.focus({ preventScroll: true });
}
function closeRadial(returnFocus = false) {
  if (!rad) return;
  rad = null;
  const box = $('#radial');
  box.classList.remove('on', 'ready');
  box.hidden = true;
  const dial = $<HTMLButtonElement>('[data-h=menu]');
  dial.setAttribute('aria-expanded','false');
  if (returnFocus) dial.focus({ preventScroll: true });
}
function bindRadial() {
  const box = $('#radial');
  box.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const b = target.closest<HTMLElement>('[data-r]');
    if (b && rad) {
      const item = rad.items[Number(b.dataset.r)];
      closeRadial();
      if (item) chooseAction(item.id);
    } else if (target.closest('.r-hub')) closeRadial(true);
  });
  box.addEventListener('pointerover', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-r]');
    if (b && rad && ev.pointerType === 'mouse') $('#r-label').textContent = rad.items[Number(b.dataset.r)].label;
  });
  box.addEventListener('keydown', (ev) => {
    if (!rad) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeRadial(true); return; }
    if (!['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'Home', 'End'].includes(ev.key)) return;
    const options = $$<HTMLButtonElement>('[data-r]', box);
    const i = options.indexOf(document.activeElement as HTMLButtonElement);
    const n = options.length;
    const j = ev.key === 'Home' ? 0 : ev.key === 'End' ? n - 1 :
      (i + (['ArrowLeft','ArrowUp'].includes(ev.key) ? -1 : 1) + n) % n;
    ev.preventDefault();
    ev.stopPropagation();
    options[j]?.focus({ preventScroll: true });
  });
  document.addEventListener('pointerdown', (ev) => {
    if (rad && !(ev.target as HTMLElement).closest('#radial,[data-h=menu]')) closeRadial();
  }, true);
}

/* ------------------------------------------------- actions on a selection */

const ENTR: [AnimIn, string, boolean?][] = [
  ['none', 'None'], ['fade', 'Fade'], ['pop', 'Pop'], ['rise', 'Rise'], ['drop', 'Drop'], ['zoom', 'Zoom'], ['blur', 'Focus'], ['slide', 'Slide'], ['bounce', 'Bounce'], ['swing', 'Swing in'], ['spin', 'Spin'],
  ['flip', '3D flip'], ['tilt', '3D tilt'], ['rise3d', '3D rise'], ['unfold', '3D unfold'],
  ['type', 'Typewriter', true], ['letters', 'Letter by letter', true], ['wave', 'Letter wave', true], ['scatter', 'Scatter in', true],
];
const LOOPS: [AnimLoop, string][] = [['none', 'Still'], ['float', 'Float'], ['breathe', 'Breathe'], ['pulse', 'Pulse'], ['wiggle', 'Wiggle'], ['swing', 'Sway'], ['hover3d', '3D hover'], ['glint', 'Glint'], ['shimmer', 'Shimmer'], ['spin', 'Slow spin']];
const SWATCHES = ['#1c1726', '#ffffff', '#f4f1ea', '#e8615a', '#d94f70', '#f2a541', '#f6d35b', '#3f8f6b', '#2f7fbf', '#5b4fbf', '#8c5a3c', '#6b7280'];
const OBJECT_SHAPES: [ShapeKind, string][] = [
  ['rect', 'Rectangle'], ['circle', 'Oval'], ['arch', 'Arch'], ['heart', 'Heart'],
  ['star', 'Star'], ['line', 'Line'], ['blob', 'Organic'], ['burst', 'Burst'], ['ribbon', 'Ribbon'],
];
const MASKS: [string, string][] = [['polaroid', 'Polaroid'], ['rounded', 'Rounded'], ['circle', 'Circle'], ['heart', 'Heart'], ['arch', 'Arch'], ['star', 'Star'], ['none', 'Square']];

function chooseAction(id: string) {
  const el = cur();
  if (!el) return;
  if (id === 'edit' || (id === 'replace' && el.type === 'text')) return startInline(el.id);
  if (id === 'replace' && el.type === 'shape') return openHud('object-shape');
  if (id === 'replace' && (el.type === 'image' || el.type === 'sticker')) {
    if (el.type === 'sticker') {
      stkQ = '';
      const activePack = PACKS.find((p) => p.items.some((item) => item.file === rel(el.src)));
      if (activePack) stkPack = activePack.id;
    }
    setTool(el.type === 'image' ? 'photo' : 'stickers', { id: el.id, kind: el.type, template: S.tpl, previous: el.src });
    return;
  }
  if (id === 'dup') return duplicate(el);
  if (id === 'del') return removeEl(el);
  if (id === 'flip') { commit(); const o = (S.ov[el.id] ??= {}); o.flipX = !el.flipX; refresh(); return; }
  openHud(id);
}
function duplicate(el: El) {
  const copy = structuredClone(el) as El;
  const k = Math.min(scene.w, scene.h) / 1000;
  copy.id = `d${Date.now()}${uid++}`;
  const sc = S.ov[el.id]?.scale ?? 1;
  copy.w /= k * sc; copy.h /= k * sc;
  if (copy.type === 'text') copy.size /= k * sc;
  commit();
  S.extra.push(copy);
  S.ov[copy.id] = { ...(S.ov[el.id] ?? {}), x: Math.min(0.95, (el.x + 50) / scene.w), y: Math.min(0.95, (el.y + 50) / scene.h), size: undefined, originFormat: S.format, placements: undefined };
  selected = copy.id;
  refresh();
}
function removeEl(el: El) {
  commit();
  S.extra = S.extra.filter((x) => x.id !== el.id);
  if (!S.removed.includes(el.id)) S.removed.push(el.id);
  select(null);
  refresh();
  toast('Deleted. Undo brings it back.');
}
function layer(el: El, how: string) {
  const ids = scene.elements.map((e) => e.id);
  const i = ids.indexOf(el.id);
  if (i < 0) return;
  const j = how === 'top' ? ids.length - 1 : how === 'bottom' ? 0 : how === 'up' ? Math.min(ids.length - 1, i + 1) : Math.max(0, i - 1);
  if (i === j) return;
  commit();
  ids.splice(i, 1);
  ids.splice(j, 0, el.id);
  S.order = ids;
  refresh();
}

function seg<T extends string>(name: string, opts: [T, string][], val: string) {
  return `<div class="seg">${opts.map(([v, l]) => `<button data-${name}="${v}" aria-pressed="${v === val}">${esc(l)}</button>`).join('')}</div>`;
}
/** Chips in one scrolling line. */
function chips<T extends string>(name: string, opts: [T, string][], val: string) {
  return opts.map(([v, l]) => `<button class="chip" data-${name}="${v}" aria-pressed="${v === val}">${esc(l)}</button>`).join('');
}

/* ------------------------------------------------------------------ dock
 * Every panel is the same compact dock under the card: a head line (title or
 * tabs, the current value, close), at most one control line (one slider, one
 * row of swatches or one row of choices), and a horizontal strip of things to
 * pick. Music keeps its larger catalogue in a bounded, scrollable grid.
 */
function dk(head: string, row = '', strip = '') {
  return `<div class="dk-head">${head}<button class="ib sm dk-x" data-dkx aria-label="Close">${ico('close', 16)}</button></div>`
    + (row ? `<div class="dk-row">${row}</div>` : '')
    + (strip ? `<div class="dk-strip">${strip}</div>` : '');
}
function tabs(name: string, opts: [string, string][], val: string) {
  return `<div class="tabs" role="tablist">${opts.map(([v, l]) => `<button role="tab" data-${name}="${v}" aria-pressed="${v === val}">${esc(l)}</button>`).join('')}</div>`;
}
/** A thin slider. Detent sliders keep the normal value in the middle of the track. */
function range(id: string, label: string, min: number, max: number, val: number, step = 1, detent = false) {
  return `<input type="range" class="kr${detent ? ' detent' : ''}" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${esc(label)}">`;
}
function paintRange(r: HTMLInputElement) {
  const p = ((+r.value - +r.min) / (+r.max - +r.min || 1)) * 100;
  const a = r.classList.contains('detent') ? Math.min(p, 50) : 0;
  const b = r.classList.contains('detent') ? Math.max(p, 50) : p;
  r.style.setProperty('--lo', `${a}%`);
  r.style.setProperty('--hi', `${b}%`);
}
function knobRow(id: string, label: string, pos: number) {
  return `<span class="lo">Less</span>${range(id, label, 0, 100, pos, 1, true)}<span class="hi">More</span>`;
}

/* Knobs map 0..100 so that the effect's normal value sits at 50 with a small snap. */
type Knob = { min: number; max: number; def: number };
const KNOBS: Record<'amount' | 'speed' | 'size', Knob> = { amount: { min: 0.2, max: 2.5, def: 1 }, speed: { min: 0.5, max: 3, def: 1 }, size: { min: 0.4, max: 2.5, def: 1 } };
const toPos = (v: number, k: Knob) => Math.round(v <= k.def ? (50 * (v - k.min)) / (k.def - k.min) : 50 + (50 * (v - k.def)) / (k.max - k.def));
const fromPos = (p: number, k: Knob) => (p <= 50 ? k.min + ((k.def - k.min) * p) / 50 : k.def + ((k.max - k.def) * (p - 50)) / 50);
const multFmt = (v: number) => (Math.abs(v - 1) < 0.01 ? 'Normal' : `${+v.toFixed(1)}×`);

let hudTab = '';
function hudHTML(kind: string, el: El): string {
  const o = S.ov[el.id] ?? {};
  const k = Math.min(scene.w, scene.h) / 1000;
  const te = el.type === 'text' ? el : null;
  const title = (t: string) => `<b>${esc(t)}</b>`;
  const out = (v: string) => `<output id="h-out">${esc(v)}</output>`;
  switch (kind) {
    case 'font': {
      const list = FONTS.filter((f) => f.scripts.includes('latin'));
      return dk(title('Font'), '', list.map((f) => `<button class="tile2 font" data-font="${f.id}" aria-pressed="${f.id === te!.font}"><i style="font-family:${esc(fontStack(f.id))}">Aa</i><span>${esc(f.label)}</span></button>`).join(''));
    }
    case 'color': {
      const c = toHex(te!.color);
      return dk(title('Color'), `<div class="sws row">${SWATCHES.map((s) => `<button data-color="${s}" aria-label="${s}" aria-pressed="${s === c}" style="--c:${s}"></button>`).join('')}<label class="sw-custom" aria-label="Any color"><input type="color" id="h-color" value="${c}"></label></div>`);
    }
    case 'size':
      if (te) { const v = Math.round(te.size / k); return dk(title('Text size') + out(String(v)), range('h-size', 'Text size', 16, 280, v)); }
      { const v = Math.round((o.scale ?? 1) * 100); return dk(title('Size') + out(`${v}%`), range('h-scale', 'Size', 20, 400, v)); }
    case 'style': {
      const tab = ['look', 'spacing', 'lines'].includes(hudTab) ? hudTab : 'look';
      const head = tabs('htab', [['look', 'Look'], ['spacing', 'Spacing'], ['lines', 'Line height']], tab);
      if (tab === 'spacing') { const v = Math.round((te!.letterSpacing ?? 0) * 100); return dk(head + out((v / 100).toFixed(2)), range('h-ls', 'Letter spacing', -5, 40, v)); }
      if (tab === 'lines') { const v = Math.round((te!.lineHeight ?? 1.15) * 100); return dk(head + out(`${v}%`), range('h-lh', 'Line height', 80, 180, v)); }
      return dk(head, `<button class="chip" data-sty="bold" aria-pressed="${(te!.weight ?? 400) >= 700}"><b>Bold</b></button><button class="chip" data-sty="italic" aria-pressed="${!!te!.italic}"><i>Italic</i></button><button class="chip" data-sty="upper" aria-pressed="${!!te!.uppercase}">ABC</button><button class="chip" data-sty="outline" aria-pressed="${!!te!.stroke}">Outline</button><button class="chip" data-sty="shadow" aria-pressed="${!!te!.shadow}">Shadow</button><span class="sep"></span>${chips('align', [['left', 'Left'], ['center', 'Center'], ['right', 'Right']], te!.align ?? 'center')}`);
    }
    case 'motion': {
      const a = el.anim ?? {};
      const tab = ['in', 'loop', 'delay', 'dur'].includes(hudTab) ? hudTab : 'in';
      const head = tabs('htab', [['in', 'Appears'], ['loop', 'Then'], ['delay', 'Starts'], ['dur', 'Length']], tab);
      if (tab === 'loop') return dk(head, chips('aloop', LOOPS, a.loop ?? 'none'));
      if (tab === 'delay') { const v = Math.round((a.delay ?? 0) * 10); return dk(head + out(fmtOut('h-delay', v)!), range('h-delay', 'Starts after', 0, 40, v)); }
      if (tab === 'dur') { const v = Math.round((a.dur ?? 0.9) * 10); return dk(head + out(fmtOut('h-dur', v)!), range('h-dur', 'Entrance length', 3, 25, v)); }
      const ent = ENTR.filter(([, , onlyText]) => !onlyText || te).map(([v, l]) => [v, l] as [string, string]);
      return dk(head, chips('ain', ent, a.in ?? 'none'));
    }
    case 'layers':
      return dk(title('Layer'), `<button class="chip" data-lay="top">To front</button><button class="chip" data-lay="up">Forward</button><button class="chip" data-lay="down">Backward</button><button class="chip" data-lay="bottom">To back</button>`);
    case 'rotate': {
      const v = Math.round(el.rot ?? 0);
      return dk(title('Rotate') + out(`${v}°`) + `<button class="chip" data-lay="straight">Straighten</button>`, range('h-rot', 'Angle', -180, 180, v));
    }
    case 'opacity': {
      const v = Math.round((el.opacity ?? 1) * 100);
      return dk(title('Opacity') + out(`${v}%`), range('h-op', 'Opacity', 10, 100, v));
    }
    case 'mask':
      return dk(title('Photo shape'), chips('mask', MASKS, (el as any).mask ?? 'none'));
    case 'object-shape':
      return el.type === 'shape' ? dk(title('Replace shape'), chips('objectshape', OBJECT_SHAPES, el.shape)) : '';
  }
  return '';
}
function fmtOut(id: string, v: number) {
  if (id === 'h-delay' || id === 'h-dur') return `${(v / 10).toFixed(1)}s`;
  if (id === 'h-ls') return (v / 100).toFixed(2);
  if (id === 'h-scale' || id === 'h-op' || id === 'h-lh') return `${v}%`;
  if (id === 'h-rot') return `${v}°`;
  return null;
}
function openHud(kind: string) {
  const el = cur();
  if (!el) return;
  if (kind !== hudKind) hudTab = '';
  hudKind = kind;
  const hud = $('#hud');
  const keep = $('.dk-row', hud)?.scrollLeft ?? 0;
  hud.innerHTML = hudHTML(kind, el);
  hud.setAttribute('aria-label', kind);
  $$<HTMLInputElement>('input.kr', hud).forEach(paintRange);
  const row = $('.dk-row', hud);
  if (row) row.scrollLeft = keep;
  const wasHidden = hud.hidden;
  hud.hidden = false;
  $('.studio').classList.add('hud-open');
  syncSheet();
  if (wasHidden) requestAnimationFrame(() => hud.classList.add('on'));
}
function positionHud() {
  /* The object panel is docked under the card, like every other panel. */
}
function closeHud() {
  hudKind = null;
  const hud = $('#hud');
  hud.classList.remove('on');
  hud.hidden = true;
  $('.studio').classList.remove('hud-open');
  syncSheet();
}
function restartAnim(explicit = false) {
  editorStart = performance.now();
  editorLastPaint = -Infinity;
  playing = explicit || ((!tool || tool === 'effects') && !hudKind && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  scrubT = null;
  scheduleEditor();
}
/** Rewind the finished edit even while its panel is open. Visual edits do
 * not start audio; only resync a soundtrack already started with Play/Replay.
 */
function previewMotionEdit() {
  if (view !== 'editor') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (playing) {
      playing = false;
      if (timelineSound) stopMusic();
    }
    scrubT = null;
  } else {
    const resync = timelineSound && musicOn;
    restartAnim(true);
    if (resync) playStudioSoundAt(0);
  }
  editorLastTimecode = -Infinity;
  syncPlaybackButton();
}
const motionRanges = new WeakSet<HTMLInputElement>();
function bindHud() {
  const hud = $('#hud');
  hud.addEventListener('pointerdown', (ev) => {
    if ((ev.target as HTMLElement).closest('input:not(#h-delay,#h-dur),button:not([data-dkx],[data-htab],[data-ain],[data-aloop])')) commit();
  });
  hud.addEventListener('click', async (ev) => {
    const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    const el = cur();
    if (!b) return;
    if (b.dataset.dkx != null) return closeHud();
    if (b.dataset.htab) {
      hudTab = b.dataset.htab;
      openHud(hudKind!);
      if (hudKind === 'motion' && ev.detail === 0) $('[data-htab="' + hudTab + '"]', hud)?.focus({ preventScroll: true });
      return;
    }
    if (!el) return;
    const d = b.dataset;
    if (d.objectshape && el.type === 'shape') {
      const choice = OBJECT_SHAPES.find(([id]) => id === d.objectshape)?.[0];
      if (choice && choice !== el.shape) {
        commit();
        (S.ov[el.id] ??= {}).shape = choice;
        await refresh();
        if (hudKind === 'object-shape') openHud('object-shape');
      }
      return;
    }
    if (d.ain || d.aloop) {
      const key = d.ain ? 'in' : 'loop';
      const value = d.ain ?? d.aloop;
      if ((el.anim?.[key] ?? 'none') === value) return;
      commit();
      const override = (S.ov[el.id] ??= {});
      override.anim = { ...override.anim, [key]: value };
      previewMotionEdit();
      await refresh();
      if (view === 'editor' && hudKind === 'motion' && selected === el.id) {
        openHud('motion');
        if (ev.detail === 0) $<HTMLButtonElement>(`#hud [data-${d.ain ? 'ain' : 'aloop'}="${value}"]`)?.focus({ preventScroll: true });
      }
      return;
    }
    const o = (S.ov[el.id] ??= {});
    const te = el.type === 'text' ? el : null;
    if (d.font) o.font = d.font;
    else if (d.color) o.color = d.color;
    else if (d.align) o.align = d.align as Ov['align'];
    else if (d.sty === 'bold') o.weight = (te!.weight ?? 400) >= 700 ? 400 : 700;
    else if (d.sty === 'italic') o.italic = !te!.italic;
    else if (d.sty === 'upper') o.uppercase = !te!.uppercase;
    else if (d.sty === 'outline') o.outline = !te!.stroke;
    else if (d.sty === 'shadow') o.shadow = !te!.shadow;
    else if (d.mask) o.mask = d.mask;
    else if (d.lay === 'straight') o.rot = 0;
    else if (d.lay) { layer(el, d.lay); return; }
    else return;
    await refresh();
    openHud(hudKind!);
  });
  hud.addEventListener('input', (ev) => {
    const r = ev.target as HTMLInputElement;
    const el = cur();
    if (!el || r.type !== 'range' && r.type !== 'color') return;
    if ((r.id === 'h-delay' || r.id === 'h-dur') && !motionRanges.has(r)) {
      commit();
      motionRanges.add(r);
    }
    const o = (S.ov[el.id] ??= {});
    const v = +r.value;
    if (r.type === 'range') paintRange(r);
    const out = $('#h-out');
    if (out) out.textContent = fmtOut(r.id, v) ?? `${v}`;
    if (r.id === 'h-size') o.size = v;
    if (r.id === 'h-scale') o.scale = v / 100;
    if (r.id === 'h-rot') o.rot = v;
    if (r.id === 'h-op') o.opacity = v / 100;
    if (r.id === 'h-ls') o.letterSpacing = v / 100;
    if (r.id === 'h-lh') o.lineHeight = v / 100;
    if (r.id === 'h-color') o.color = r.value;
    if (r.id === 'h-delay') o.anim = { ...(o.anim ?? {}), delay: v / 10 };
    if (r.id === 'h-dur') o.anim = { ...(o.anim ?? {}), dur: v / 10 };
    quick();
  });
  hud.addEventListener('change', (ev) => {
    const r = ev.target as HTMLInputElement;
    if (motionRanges.delete(r)) {
      previewMotionEdit();
      drawEditor();
      save();
    }
  });
}

/* ------------------------------------------------------- inline text edit */

function positionTextEditor() {
  const d = $<HTMLDialogElement>('#dlg-edit-text');
  const v = window.visualViewport;
  const w = v?.width ?? innerWidth, h = v?.height ?? innerHeight;
  d.style.setProperty('--text-left', `${(v?.offsetLeft ?? 0) + w / 2}px`);
  d.style.setProperty('--text-top', `${(v?.offsetTop ?? 0) + h / 2}px`);
  d.style.setProperty('--text-width', `${Math.max(1, w - 24)}px`);
  d.style.setProperty('--text-height', `${Math.max(1, h - 20)}px`);
}
function startInline(id: string) {
  const el = scene.elements.find((e) => e.id === id);
  if (view !== 'editor' || !el || el.type !== 'text' || inlineId) return;
  select(id);
  closeRadial();
  closeHud();
  if (playing) {
    playing = false;
    scrubT = null;
    if (editorFrame) cancelAnimationFrame(editorFrame);
    editorFrame = 0;
    if (timelineSound) stopMusic();
    syncPlaybackButton();
  }
  inlineId = id;
  const ta = $<HTMLTextAreaElement>('#inline-ed');
  ta.value = el.text;
  drawEditor();
  positionTextEditor();
  // Keep focus in the original tap: iOS won't open the keyboard after a timer.
  $<HTMLDialogElement>('#dlg-edit-text').showModal();
  ta.focus({ preventScroll: true });
  ta.setSelectionRange(0, 0);
  ta.scrollTop = 0;
}
function endInline(apply = true) {
  if (!inlineId) return;
  const id = inlineId;
  inlineId = null;
  const el = scene.elements.find((e) => e.id === id);
  const ta = $<HTMLTextAreaElement>('#inline-ed');
  $<HTMLDialogElement>('#dlg-edit-text').close();
  if (apply && el?.type === 'text' && ta.value !== el.text) {
    const { text, removed } = stripLinks(ta.value);
    if (text !== el.text) {
      commit();
      (S.ov[id] ??= {}).text = text;
      save();
      void refresh();
    }
    if (removed.length) toast("Cards can't hold web links or e-mail addresses, so they'll be left out.");
  }
  drawEditor();
}

/* ------------------------------------------------------------ tool panels */

let stkPack = 'fluent-3d';
let stkQ = '';
/** Selected effect in the effects dock: an index into S.effects, 'cam' for the camera, or null. */
let fxSel: number | 'cam' | null = null;
let fxParam: 'amount' | 'speed' | 'size' | 'color' | 'layer' = 'amount';
function effectPlace(effect: EffectLayer) {
  if (effect.plane === 'after' && scene.elements.some((el) => el.id === effect.after)) return 'after';
  return effect.plane === 'behind' ? 'behind' : 'front';
}
function effectNeighbor(i: number, direction: number) {
  const picked = S.effects[i], plane = effectPlace(picked);
  for (let j = i + direction; j >= 0 && j < S.effects.length; j += direction) {
    const other = S.effects[j];
    if (effectPlace(other) === plane && (plane !== 'after' || other.after === picked.after)) return j;
  }
  return -1;
}
function effectLayerControls(effect: EffectLayer, i: number) {
  const plane = effectPlace(effect);
  const options = scene.elements.map((el, index) => {
    const text = el.type === 'text' ? el.text.replace(/\s+/g, ' ').trim().slice(0, 30) : '';
    const label = text || (el.type === 'image' ? 'Photo' : el.type === 'shape' ? 'Shape' : el.type === 'sticker' ? 'Sticker' : 'Text');
    return `<option value="${esc(el.id)}"${el.id === effect.after ? ' selected' : ''}>${index + 1}. ${esc(label)}</option>`;
  }).join('');
  const choice = (id: string, label: string, disabled = false) =>
    `<button type="button" class="chip" data-fxplane="${id}" aria-pressed="${plane === id}"${disabled ? ' disabled' : ''}>${label}</button>`;
  const move = (direction: number, label: string) =>
    `<button type="button" class="chip" data-fxorder="${direction}"${effectNeighbor(i, direction) < 0 ? ' disabled' : ''}>${label}</button>`;
  return `<div class="fx-layer"><div role="group" aria-label="Effect layer">${choice('behind','Behind elements')}${choice('after','After object', !options)}${choice('front','In front')}</div>
    ${plane === 'after' ? `<label>Place after <select data-fxafter aria-label="Place effect after object">${options}</select></label>` : ''}
    ${S.effects.length > 1 ? `<div role="group" aria-label="Order among effects on this layer">${move(-1,'Send backward')}${move(1,'Bring forward')}</div>` : ''}
  </div>`;
}
let textTab: 'add' | 'ideas' = 'add';
let lastTool: string | null = null;
const TOOLS: [string, string, string][] = [['text', 'Text', 'text'], ['stickers', 'Stickers', 'sticker'], ['photo', 'Photo', 'photo'], ['colors', 'Colors', 'palette'], ['effects', 'Effects', 'effects'], ['music', 'Music', 'music'], ['delivery', 'Delivery', 'gift'], ['size', 'Size', 'size']];
let rvTab: 'color' | 'accent' | 'liner' = 'color';
const TEXT_PRESETS: { label: string; font: string; size: number; weight: number; text: string }[] = [
  { label: 'Heading', font: 'fraunces', size: 104, weight: 700, text: 'Big news' },
  { label: 'Handwritten', font: 'caveat', size: 72, weight: 700, text: 'Love you lots' },
  { label: 'Signature', font: 'greatvibes', size: 80, weight: 400, text: 'With love' },
  { label: 'Poster', font: 'bebas', size: 110, weight: 400, text: 'HOORAY' },
  { label: 'Small print', font: 'nunito', size: 40, weight: 400, text: 'See you on Saturday at 6' },
];
const CAMS: [CameraMove, string][] = [['none', 'Still'], ['push', 'Push in'], ['parallax', 'Parallax'], ['orbit', 'Orbit']];
const paletteCss = (id: string) => {
  const p = PALETTE_BY_ID.get(id)!;
  return p.bg.type === 'solid' ? p.bg.color : `linear-gradient(135deg,${p.bg.stops.map((s) => s[1]).join(',')})`;
};

const STUDIO_TRACKS: Record<string, string> = {
  ...Object.fromEntries(CURATED_RECORDINGS.map(t => [t.id, t.description + ' · recording'])),
  'mirrorball': 'Disco guitar & bass',
  'woodland-postcard': 'Fingerpicked acoustic guitar',
  'velvet-room': 'Neo-soul keys',
  'snow-globe': 'Holiday celesta',
  'silver-screen': 'Cinematic strings',
  'after-hours-trio': 'Jazz trio',
  'neon-letter': 'Electropop',
  'mango-sunrise': 'Afro-Cuban groove',
  'first-light': 'Cinematic piano',
  'terrace-bossa': 'Nylon guitar & brushes',
  'paper-lanterns': 'Lo-fi Rhodes & dusty drums',
  'confetti-club': 'Muted guitar & funk bass',
  'blue-hour': 'Ambient nocturne',
  'ribbon-parade': 'Bright chamber strings',
  'sax-and-piano': 'Intimate sax & keys · recording',
  'swingshot': 'Retro swing · recording',
};
const SOUND_FILTERS = [['all', 'All'], ['recordings', 'CC0 recordings'], ['upbeat', 'Upbeat'], ['gentle', 'Gentle'], ['romantic', 'Romantic'], ['holiday', 'Festive']] as const;
let soundFilter: typeof SOUND_FILTERS[number][0] = 'all';
function matchesSoundMood(track: typeof TRACKS[number]) {
  const { mood } = track;
  switch (soundFilter) {
    case 'recordings': return CC0_RECORDING_IDS.has(track.id);
    case 'upbeat': return ['happy', 'party', 'playful'].includes(mood);
    case 'gentle': return ['calm', 'tender'].includes(mood);
    case 'romantic': return mood === 'romantic';
    case 'holiday': return mood === 'festive';
    default: return true;
  }
}

function popHTML(t: string): string {
  const tpl = TEMPLATE_BY_ID.get(S.tpl)!;
  switch (t) {
    case 'text': {
      const head = tabs('ttab', [['add', 'Add text'], ['ideas', 'What to write']], textTab) + `<span class="hint1">or tap card text to edit</span>`;
      if (textTab === 'ideas') {
        const msgs = OCC[tpl.occasion]?.messages ?? [];
        return dk(head, '', msgs.slice(0, 16).map((m, i) => `<button class="msg" data-msg="${i}"><small>${esc(cap(m.tone))}</small>${esc(m.t)}</button>`).join(''));
      }
      return dk(head, '', TEXT_PRESETS.map((p, i) => `<button class="tile2 preset" data-preset="${i}"><i style="font-family:${esc(fontStack(p.font))};font-weight:${p.weight}">${esc(p.text.split(' ').slice(0, 2).join(' '))}</i><span>${esc(p.label)}</span></button>`).join(''));
    }
    case 'stickers': {
      const pack = PACKS.find((p) => p.id === stkPack) ?? PACKS[0];
      const q = stkQ.trim().toLowerCase();
      const items = pack.items.filter((i) => !q || i.id.includes(q) || i.tags.some((g) => g.includes(q)));
      const head = tabs('pack', PACKS.map((p) => [p.id, p.label] as [string, string]), pack.id)
        + `<label class="search sm">${ico('search', 16)}<input id="stk-q" type="search" placeholder="Search" value="${esc(stkQ)}" aria-label="Search stickers"></label>`;
      const grid = items.length
        ? `<div class="stk2${pack.id === 'icons' ? ' stk-line' : ''}">${items.map((i) => `<button data-stk="${esc(i.file)}" aria-label="${esc(i.id.replace(/-/g, ' '))}" title="${esc(i.id.replace(/-/g, ' '))}"><img data-sticker-thumb="/${esc(i.file.replace(/^\/+/, ''))}" alt="" width="44" height="44" draggable="false"></button>`).join('')}</div>`
        : '<p class="hint1">Nothing found. Try another word.</p>';
      const replacing = replacement?.kind === 'sticker';
      return (replacing ? dk('<b>Replace sticker</b>', head, grid) : dk(head, '', grid)) + (items.length ? `<p class="credit stk-credit">${esc(pack.attribution ?? pack.source)}</p>` : '');
    }
    case 'photo':
      return dk(replacement?.kind === 'image' ? '<b>Replace photo</b>' : '<b>Photo</b>', `<label class="btn file sm">${ico('photo', 18)} ${replacement?.kind === 'image' ? 'Choose a photo' : 'Add a photo'}<input type="file" accept="image/*" id="photo-in" hidden></label><span class="hint1 wrap">${replacement?.kind === 'image' ? 'Keeps the current frame, crop and animation.' : "It stays on this device unless you send the card. Photos with QR codes or links can't be used."}</span>`);
    case 'colors':
      return dk('<b>Card colors</b>', '', PALETTES.map((p) => `<button class="pal" data-pal="${p.id}" aria-pressed="${p.id === S.palette}" style="background:${paletteCss(p.id)}" aria-label="${p.id} colors"><i style="background:${p.accent}"></i></button>`).join(''));
    case 'effects': {
      const kinds = Object.keys(EFFECT_INFO) as Exclude<Effect, 'none'>[];
      if (typeof fxSel === 'number' && !S.effects[fxSel]) fxSel = null;
      const f = typeof fxSel === 'number' ? S.effects[fxSel] : null;
      let head: string;
      let row = '';
      if (fxSel === 'cam') {
        head = `<b>Camera move</b><span class="hint1">Moves the whole card for depth</span>`;
        row = chips('cam', CAMS, S.camera);
      } else if (f) {
        const info = EFFECT_INFO[f.kind as Exclude<Effect, 'none'>];
        const params: [string, string][] = [['layer', 'Layer'], ['amount', 'Amount'], ['speed', 'Speed'], ['size', 'Size']];
        if (info?.tint) params.push(['color', 'Color']);
        if (fxParam === 'color' && !info?.tint) fxParam = 'amount';
        const val = fxParam === 'color' || fxParam === 'layer' ? '' : multFmt((f as any)[fxParam] ?? 1);
        head = tabs('fxp', params, fxParam) + `<span class="sp"></span><button class="ib sm" data-fxdel aria-label="Remove ${esc(info?.label ?? f.kind)}">${ico('trash', 17)}</button>`;
        row = fxParam === 'layer' ? effectLayerControls(f, fxSel as number) : fxParam === 'color'
          ? `<div class="sws row"><button data-fxc="" aria-pressed="${!f.color}" class="festive" aria-label="Its own colors"></button>${SWATCHES.slice(1, 12).map((c) => `<button data-fxc="${c}" aria-pressed="${f.color === c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</div>`
          : knobRow('knob', EFFECT_INFO[f.kind as Exclude<Effect, 'none'>]?.label + ' ' + fxParam, toPos((f as any)[fxParam] ?? 1, KNOBS[fxParam])) + `<output id="k-out">${val}</output>`;
      } else {
        head = `<b>Effects</b><span class="hint1">${S.effects.length ? 'Tap one on your card to adjust it, or add more to stack them' : 'Tap one to add it to your card'}</span>`;
      }
      const camLabel = CAMS.find((c) => c[0] === S.camera)?.[1] ?? 'Still';
      const strip = `<button class="fxc" data-fxcam aria-pressed="${fxSel === 'cam'}" data-on="${S.camera !== 'none'}"><i class="th cam">${ico('camera', 22)}<b></b></i><span>${esc(camLabel)}</span></button>`
        + kinds.map((kd) => {
          const i = S.effects.findIndex((e) => e.kind === kd);
          return `<button class="fxc" data-fx="${kd}" aria-pressed="${i >= 0 && i === fxSel}" data-on="${i >= 0}"><i class="th"><canvas data-fxthumb="${kd}" width="112" height="112"></canvas><b></b></i><span>${esc(EFFECT_INFO[kd].label)}</span></button>`;
        }).join('');
      return dk(head, row, strip);
    }
    case 'music': {
      const selected = TRACKS.find((m) => m.id === S.music);
      const subtitle = selected ? 'Selected: ' + selected.label.split(' · ')[0] : 'No music selected. MP4 will be silent.';
      const head = `<div class="rd-lead"><b>Soundtrack</b><span class="hint1">${esc(subtitle)}</span></div><span class="sp"></span>`
        + (selected ? `<button class="chip" id="play-music">${studioListenLabel()}</button>` : '');
      const row = SOUND_FILTERS.map(([id, text]) =>
        `<button class="chip" data-sndfilter="${id}" aria-pressed="${soundFilter === id}">${esc(text)}</button>`).join('');
      const order = Object.keys(STUDIO_TRACKS);
      const rank = (id: string) => order.includes(id) ? order.indexOf(id) : order.length;
      const choices = [...TRACKS].sort((a, b) => rank(a.id) - rank(b.id))
        .filter(matchesSoundMood);
      const tracks = choices.map((m) => `<button class="chip sound-choice" data-mus="${m.id}" aria-pressed="${m.id === S.music}">
        <span>${esc(STUDIO_TRACKS[m.id] ? m.label.split(' · ')[0] : m.label)}</span><small>${esc(STUDIO_TRACKS[m.id] ?? (m.mood[0].toUpperCase() + m.mood.slice(1)))}</small></button>`).join('');
      const count = soundFilter === 'all' ? `${TRACKS.length} tracks` : `${choices.length} of ${TRACKS.length} tracks`;
      return dk(head, row) + `<p class="sound-help">${count} · Tap a track to hear it.${soundFilter === 'recordings' ? ' <a href="/audio/credits.txt" target="_blank" rel="noopener">Music credits</a>' : ''}</p><div class="sound-grid" role="group" aria-label="Choose a soundtrack">
        <button class="chip sound-choice" data-mus="" aria-pressed="${!S.music}"><span>No music</span><small>Silent card</small></button>${tracks}</div>`;
    }
    case 'delivery': {
      const D = S.delivery;
      const edition = editionOpening(D.kind);
      const tabsFor: Partial<Record<RevealKind, [string, string][]>> = {
        envelope: [['color', 'Paper'], ['liner', 'Liner'], ['accent', 'Seal']],
        giftbox: [['color', 'Box'], ['accent', 'Ribbon']],
        curtain: [['color', 'Curtain'], ['accent', 'Trim']],
        polaroid: [],
        scratch: [['color', 'Foil']],
      };
      const selected = revealOption(D.kind);
      const tb = tabsFor[D.kind] ?? [];
      if (!tb.some((x) => x[0] === rvTab)) rvTab = 'color';
      const head = `<div class="rd-lead"><b>Opening style</b><span class="hint1">${esc(selected.label)} · ${esc(gestureName[selected.gesture])}</span></div>
        <span class="sp"></span><button class="chip" data-rvprev>${ico('play', 14)} Try opening</button>`;
      const sw = (list: [string, string][], key: string, val: string) => `<div class="sws row">${list.map(([c, n]) => `<button data-${key}="${c}" aria-pressed="${c === val}" style="--c:${c}" aria-label="${esc(n)}"></button>`).join('')}</div>`;
      let row = '';
      if (edition) row = `<span class="hint1 wrap">${esc(selected.hint)}. Studio opening · fixed art direction.</span>`;
      else if (D.kind === 'polaroid') row = '<span class="hint1 wrap">Hold, then release. The frame includes your name if you add one.</span>';
      else {
        const values = rvTab === 'liner' ? LINERS.map(([id, l]) => `<button class="chip" data-rvl="${id}" aria-pressed="${id === D.liner}">${esc(l)}</button>`).join('')
          : rvTab === 'accent' ? sw(ACCENTS, 'rva', D.accent) + (D.kind === 'envelope' ? `<label class="seal-in">Letter<input id="rv-seal" maxlength="2" value="${esc(D.seal)}" aria-label="Letter on the seal"></label>` : '')
          : sw(D.kind === 'scratch' ? FOILS : MATERIALS, 'rvc', D.color);
        row = (tb.length > 1 ? tabs('rvtab', tb, rvTab) : '') + values;
      }
      const strip = REVEALS.map((r) => {
        const studio = Boolean(editionOpening(r.id));
        return `<button class="fxc rd-tile" data-rv="${r.id}" aria-pressed="${r.id === D.kind}" aria-label="${esc(r.label)}, ${esc(gestureName[r.gesture])}" title="${esc(r.hint)}"><i class="th rvth" data-rvth="${r.id}" aria-hidden="true"></i>
          <span class="rd-title">${esc(r.label)}</span><span class="rd-kind">${gestureIcon(r.gesture)}${esc(gestureName[r.gesture])}${studio ? '<i title="Studio opening"></i>' : ''}</span></button>`;
      }).join('');
      return dk(head, row, strip);
    }
    case 'size':
      return dk('<b>Card size</b><span class="hint1">Videos can use any size when you download</span>', '', (Object.keys(FORMATS) as FormatId[]).map((f) => { const F = FORMATS[f]; const r = F.w / F.h; return `<button class="tile2 fmt" data-fmt="${f}" aria-pressed="${f === S.format}"><i><em style="aspect-ratio:${F.w}/${F.h};${r >= 1 ? 'width:34px' : 'height:34px'}"></em></i><span>${esc(F.label)}</span></button>`; }).join(''));
  }
  return '';
}
/**
 * Safari can leave native lazy images blank when a transformed dock reveals a
 * horizontal scrollport. Assign src directly to the visible range and a little
 * ahead of it; even a large pack stays cheap on a narrow phone.
 */
function mountStickerThumbnails(strip: HTMLElement) {
  const grid = strip.querySelector<HTMLElement>('.stk2')!;
  const thumbs = $$<HTMLImageElement>('img[data-sticker-thumb]', grid);
  let frame = 0;
  const load = (img?: HTMLImageElement) => {
    if (img && !img.hasAttribute('src')) img.src = img.dataset.stickerThumb!;
  };
  const loadVisible = () => {
    frame = 0;
    const root = strip.getBoundingClientRect();
    const rack = grid.getBoundingClientRect();
    if (root.width < 1 || rack.width < 1 || !thumbs.length) return;
    const style = getComputedStyle(grid);
    const rows = style.gridTemplateRows.split(/\s+/).length;
    const column = parseFloat(style.gridAutoColumns) || 52;
    const stride = column + (parseFloat(style.columnGap) || 0);
    const first = Math.max(0, Math.floor((root.left - rack.left) / stride) - 1);
    const last = Math.ceil((root.right - rack.left) / stride) + 1;
    for (let i = first * rows; i < Math.min(last * rows, thumbs.length); i++) load(thumbs[i]);
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(loadVisible); };
  strip.addEventListener('scroll', queue, { passive: true });
  strip.addEventListener('focusin', (event) => load((event.target as HTMLElement).querySelector<HTMLImageElement>('img[data-sticker-thumb]') ?? undefined));
  const resize = new ResizeObserver(queue);
  resize.observe(strip);
  loadVisible();
  return () => {
    strip.removeEventListener('scroll', queue);
    resize.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
}
let releaseStickerThumbnails: (() => void) | undefined;

function renderPop(force = false) {
  const pop = $('#pop');
  $('#ed-stage').classList.toggle('pop-open', !!tool);
  $$('#rail button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
  if (!tool) { releaseStickerThumbnails?.(); releaseStickerThumbnails = undefined; pop.classList.remove('on'); pop.hidden = true; lastTool = null; syncSheet(); return; }
  if (!force && pop.contains(document.activeElement) && document.activeElement !== pop && !(document.activeElement as HTMLElement).matches('button')) return;
  const same = lastTool === tool;
  const stickerView = tool === 'stickers' ? `${stkPack}:${stkQ}` : '';
  const sameStrip = same && (tool !== 'stickers' || pop.dataset.stickerView === stickerView);
  const keep = sameStrip ? $('.dk-strip', pop)?.scrollLeft ?? 0 : 0;
  pop.dataset.stickerView = stickerView;
  const keepRow = same ? $('.dk-row', pop)?.scrollLeft ?? 0 : 0;
  const keepMusic = same && tool === 'music' ? $('.sound-grid', pop)?.scrollTop ?? 0 : 0;
  const active = document.activeElement as HTMLElement | null;
  const focusedEffect = same && tool === 'effects' && active?.matches(':focus-visible') && pop.contains(active) ? active : null;
  const effectControl = focusedEffect && ['data-fx', 'data-fxcam', 'data-fxp', 'data-cam', 'data-fxc', 'data-fxdel'].find((key) => focusedEffect.hasAttribute(key));
  const focusedMusic = same && tool === 'music' && pop.contains(document.activeElement)
    ? (document.activeElement as HTMLElement).dataset.mus : undefined;
  pop.setAttribute('aria-label', TOOLS.find((x) => x[0] === tool)![1]);
  pop.dataset.tool = tool;
  releaseStickerThumbnails?.();
  releaseStickerThumbnails = undefined;
  pop.innerHTML = popHTML(tool);
  $$<HTMLInputElement>('input.kr', pop).forEach(paintRange);
  const strip = $('.dk-strip', pop);
  if (strip) {
    strip.scrollLeft = keep;
    const on = $('[aria-pressed=true]', strip) as HTMLElement | null;
    if (on && (on.offsetLeft < strip.scrollLeft || on.offsetLeft + on.offsetWidth > strip.scrollLeft + strip.clientWidth)) strip.scrollLeft = on.offsetLeft - 12;
  }
  const row = $('.dk-row', pop);
  if (row) row.scrollLeft = keepRow;
  if (tool === 'music') {
    $('.sound-grid', pop).scrollTop = keepMusic;
    if (focusedMusic != null) $$<HTMLButtonElement>('[data-mus]', pop).find((b) => b.dataset.mus === focusedMusic)?.focus({ preventScroll: true });
  }
  lastTool = tool;
  if (tool === 'effects') {
    drawEffectSwatches();
    if (effectControl && focusedEffect) {
      const target = $<HTMLButtonElement>(`[${effectControl}="${CSS.escape(focusedEffect.getAttribute(effectControl)!)}"]`, pop)
        ?? $<HTMLButtonElement>('[aria-pressed=true][data-fx], [data-fxcam]', pop);
      target?.focus({ preventScroll: true });
    }
  }
  if (tool === 'delivery') paintRevealThumbs();
  if (pop.hidden) { pop.hidden = false; requestAnimationFrame(() => pop.classList.add('on')); }
  if (tool === 'stickers' && strip?.querySelector('.stk2')) releaseStickerThumbnails = mountStickerThumbnails(strip);
  syncSheet();
}
function setTool(t: string | null, target: Replacement | null = null) {
  tool = !target && t === tool ? null : t;
  replacement = target;
  // Let the tray scroll without a competing card render. Play and Replay
  // are still available if someone deliberately wants to audition the card.
  if (tool && playing) {
    playing = false;
    scrubT = null;
    if (editorFrame) cancelAnimationFrame(editorFrame);
    editorFrame = 0;
    if (timelineSound) stopMusic();
    syncPlaybackButton();
  }
  if (tool) closeHud();
  if (tool === 'effects') fxSel = null;
  renderPop(true);
  drawEditor();
}

/* Still swatches are drawn once; changing an effect plays it on the card. */
function drawEffectSwatches() {
  const t = 2.2;
  for (const cv of $$<HTMLCanvasElement>('#pop canvas[data-fxthumb]')) {
    const kind = cv.dataset.fxthumb as Exclude<Effect, 'none'>;
    const x = cv.getContext('2d')!;
    const W = cv.width;
    x.setTransform(1, 0, 0, 1, 0, 0);
    const g = x.createLinearGradient(0, 0, W * 0.4, W);
    const light = kind === 'confetti' || kind === 'streamers' || kind === 'balloons' || kind === 'hearts';
    const mid = kind === 'shine' || kind === 'petals';
    g.addColorStop(0, light ? '#fbe4dc' : mid ? '#8a4f86' : '#2b2240');
    g.addColorStop(1, light ? '#f1b7ab' : mid ? '#3a2148' : '#13111c');
    x.fillStyle = g;
    x.fillRect(0, 0, W, W);
    x.scale(W / 160, W / 160);
    const on = S.effects.find((e) => e.kind === kind);
    const amt = kind === 'balloons' || kind === 'lanterns' || kind === 'bokeh' ? 0.5 : kind === 'petals' ? 1.6 : 0.7;
    drawEffect(x, { kind, amount: amt, size: kind === 'aurora' || kind === 'fireworks' ? 1 : 2.2, color: on?.color }, 160, 160, t, 8, 5);
  }
}

let uid = 1;
function addExtra(el: El) {
  commit();
  S.extra.push(el);
  S.ov[el.id] = { originFormat: S.format, x: 0.5, y: el.type === 'text' ? 0.86 : 0.5 };
  selected = el.id;
  restartAnim();
  refresh();
}

function replaceAsset(target: Replacement, src: string): boolean {
  const el = scene.elements.find((item) => item.id === target.id);
  if (replacement !== target || view !== 'editor' || S.tpl !== target.template || !el
    || (el.type !== 'sticker' && el.type !== 'image') || el.type !== target.kind
    || el.src !== target.previous) return false;
  if (el.src !== rel(src)) {
    commit();
    // Extra elements already have storage; preserve every field but the asset.
    // Base/template elements instead use their existing stable override key.
    const own = S.extra.find((item) => item.id === target.id);
    if (own && (own.type === 'sticker' || own.type === 'image')) own.src = src;
    else (S.ov[target.id] ??= {}).src = src;
    selected = target.id;
    setTool(null);
    void refresh();
    toast(target.kind === 'image' ? 'Photo replaced.' : 'Sticker replaced.');
  } else setTool(null);
  return true;
}

function bindPop() {
  const body = $('#pop');
  body.addEventListener('click', async (ev) => {
    const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!b) return;
    const d = b.dataset;
    if (d.dkx != null) { setTool(null); return; }
    if (d.pal) { commit(); S.palette = d.pal; await refresh(); renderPop(true); }
    else if (d.fmt) { commit(); S.designFormat ??= S.format; S.format = d.fmt as FormatId; select(null); await refresh(); renderPop(true); }
    else if (d.sndfilter != null) {
      const choice = SOUND_FILTERS.find(([id]) => id === d.sndfilter);
      if (choice) { soundFilter = choice[0]; renderPop(true); }
    }
    else if (d.mus != null) {
      if (S.music !== d.mus) { commit(); S.music = d.mus; }
      studioMuted = false;
      if (S.music) void startMusic(); else stopMusic();
      await refresh();
      renderPop(true);
    }
    else if (d.ttab) { textTab = d.ttab as typeof textTab; renderPop(true); }
    else if (d.msg) {
      const m = OCC[TEMPLATE_BY_ID.get(S.tpl)!.occasion].messages[+d.msg];
      commit();
      (S.ov.subline ??= {}).text = m.t;
      await refresh();
      renderPop(true);
      toast('Added to your card. Tap the words on the card to change them.');
    } else if (d.preset) {
      const p = TEXT_PRESETS[+d.preset];
      addExtra({ type: 'text', id: `t${Date.now()}${uid++}`, role: 'text', text: p.text, font: p.font, size: p.size, weight: p.weight, color: contrastOf(paletteBg()), align: 'center', x: 0, y: 0, w: 800, h: p.size * 1.4, anim: { in: 'rise3d', delay: 0.2 } } as TextEl);
      if (selected) startInline(selected);
    } else if (d.stk) {
      if (replacement?.kind === 'sticker') { replaceAsset(replacement, d.stk); return; }
      const icon = d.stk.startsWith('packs/icons/');
      addExtra({ type: 'sticker', id: `s${Date.now()}${uid++}`, src: d.stk, x: 0, y: 0, w: icon ? 170 : 240, h: icon ? 170 : 240, anim: { in: 'pop', delay: 0.15, loop: icon ? 'none' : 'hover3d' } });
    } else if (d.pack) { stkPack = d.pack; renderPop(true); }
    else if (d.fxcam != null) { fxSel = fxSel === 'cam' ? null : 'cam'; renderPop(true); }
    else if (d.fx) {
      const i = S.effects.findIndex((e) => e.kind === d.fx);
      if (i < 0) {
        commit();
        S.effects.push({ kind: d.fx as Effect });
        fxSel = S.effects.length - 1;
        fxParam = 'amount';
        previewMotionEdit();
        await refresh();
      } else fxSel = fxSel === i ? null : i;
      renderPop(true);
    }
    else if (d.fxp) { fxParam = d.fxp as typeof fxParam; renderPop(true); }
    else if ((d.fxplane === 'behind' || d.fxplane === 'after' || d.fxplane === 'front') && typeof fxSel === 'number') {
      const f = S.effects[fxSel];
      if (f.plane === d.fxplane && effectPlace(f) === d.fxplane) return;
      const anchor = scene.elements.find((el) => el.id === selected) ?? scene.elements[0];
      if (d.fxplane === 'after' && !anchor) return;
      commit();
      f.plane = d.fxplane;
      if (d.fxplane === 'after' && anchor) f.after = anchor.id;
      else delete f.after;
      previewMotionEdit();
      await refresh(); renderPop(true);
      $(`#pop [data-fxplane="${d.fxplane}"]`)?.focus({ preventScroll: true });
    }
    else if ((d.fxorder === '-1' || d.fxorder === '1') && typeof fxSel === 'number') {
      const next = effectNeighbor(fxSel, +d.fxorder);
      if (next < 0) return;
      commit();
      [S.effects[fxSel], S.effects[next]] = [S.effects[next], S.effects[fxSel]];
      fxSel = next;
      previewMotionEdit();
      await refresh(); renderPop(true);
      const control = $(`#pop [data-fxorder="${d.fxorder}"]:not(:disabled)`) ?? $('#pop [data-fxp="layer"]');
      control?.focus({ preventScroll: true });
    }
    else if (d.fxdel != null && typeof fxSel === 'number') { commit(); S.effects.splice(fxSel, 1); fxSel = null; previewMotionEdit(); await refresh(); renderPop(true); }
    else if (d.fxc != null && typeof fxSel === 'number') { const f = S.effects[fxSel]; if ((f.color ?? '') === d.fxc) return; commit(); if (d.fxc) f.color = d.fxc; else delete f.color; previewMotionEdit(); await refresh(); renderPop(true); }
    else if (d.cam && S.camera !== d.cam) { commit(); S.camera = d.cam as CameraMove; previewMotionEdit(); await refresh(); renderPop(true); }
    else if (b.id === 'play-music') toggleStudioSound();
    else if (d.rv) { commit(); const k = d.rv as RevealKind; const occ = TEMPLATE_BY_ID.get(S.tpl)!.occasion; const def = defaultDelivery(occ); S.delivery = k === 'scratch' ? { ...S.delivery, kind: k, color: FOILS[1][0] } : { ...(def.kind === k ? def : S.delivery), kind: k, ...(S.delivery.kind === 'scratch' ? { color: def.color } : {}) }; S.dlvSet = true; save(); renderPop(true); }
    else if (d.rvtab) { rvTab = d.rvtab as typeof rvTab; renderPop(true); }
    else if (d.rvc) { commit(); S.delivery = { ...S.delivery, color: d.rvc }; S.dlvSet = true; save(); renderPop(true); }
    else if (d.rva) { commit(); S.delivery = { ...S.delivery, accent: d.rva }; S.dlvSet = true; save(); renderPop(true); }
    else if (d.rvl) { commit(); S.delivery = { ...S.delivery, liner: d.rvl as Delivery['liner'] }; S.dlvSet = true; save(); renderPop(true); }
    else if (d.rvprev != null) { enterStudioPreview('delivery'); }
  });
  body.addEventListener('change', async (ev) => {
    const tgt = ev.target as HTMLInputElement;
    if (tgt.hasAttribute('data-fxafter') && typeof fxSel === 'number' && S.effects[fxSel].after !== tgt.value && scene.elements.some((el) => el.id === tgt.value)) {
      commit();
      S.effects[fxSel].after = tgt.value;
      previewMotionEdit();
      await refresh(); renderPop(true);
      $('#pop [data-fxafter]')?.focus({ preventScroll: true });
      return;
    }
    if (tgt.id === 'rv-seal') { commit(); S.delivery = { ...S.delivery, seal: [...tgt.value.trim()].slice(0, 2).join('') || 'Y' }; S.dlvSet = true; save(); renderPop(true); }
  });
  body.addEventListener('input', (ev) => {
    const tgt = ev.target as HTMLInputElement;
    if (tgt.id === 'stk-q') { stkQ = tgt.value; const pos = tgt.selectionStart; renderPop(true); const n = $<HTMLInputElement>('#stk-q'); n.focus(); n.setSelectionRange(pos, pos); return; }
    if (tgt.id === 'knob' && typeof fxSel === 'number' && fxParam !== 'color' && fxParam !== 'layer') {
      const f = S.effects[fxSel];
      const v = fromPos(+tgt.value, KNOBS[fxParam]);
      const rounded = Math.round(v * 100) / 100;
      if ((f[fxParam] ?? 1) !== rounded) {
        if (!motionRanges.has(tgt)) { commit(); motionRanges.add(tgt); }
        f[fxParam] = rounded;
      }
      paintRange(tgt);
      const out = $('#k-out');
      if (out) out.textContent = multFmt(v);
      tgt.setAttribute('aria-valuetext', multFmt(v));
      quick();
    }
  });
  body.addEventListener('change', (ev) => {
    const tgt = ev.target as HTMLInputElement;
    if (motionRanges.delete(tgt)) {
      previewMotionEdit();
      drawEditor();
      save();
    }
    if (tgt.id === 'photo-in' && tgt.files?.[0]) addPhoto(tgt.files[0], replacement?.kind === 'image' ? replacement : null).finally(() => { tgt.value = ''; });
  });
}
/** Adds a photo after checking it holds no QR code: a card may only carry our own QR. */
async function addPhoto(file: File, target: Replacement | null = null) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    toast("That file isn't a photo this browser can open. Try a JPG or PNG.");
    return;
  }
  toast('Checking your photo…');
  if (await hasQRCode(img)) {
    URL.revokeObjectURL(url);
    toast("This photo has a QR code in it, so it can't go on a card. Please pick another photo.");
    return;
  }
  if (target) {
    if (!replaceAsset(target, url)) URL.revokeObjectURL(url);
    return;
  }
  addExtra({ type: 'image', id: `p${Date.now()}`, src: url, mask: 'polaroid', x: 0, y: 0, w: 520, h: 520, rot: -3, anim: { in: 'flip', delay: 0.2, loop: 'hover3d' } });
  toast('Photo added. Tap it to change its shape or animation.');
}
function paletteBg() {
  const p = PALETTE_BY_ID.get(S.palette)!;
  return p.bg.type === 'solid' ? p.bg.color : p.bg.stops[0][1];
}

/* ----------------------------------------------------------- bottom strip */

let stripOcc = '';
let stripPremium = false;
let stripCache = '';
function renderStrip() {
  const tpl = TEMPLATE_BY_ID.get(S.tpl)!;
  const occ = tpl.occasion;
  if (stripOcc !== occ || !stripCache) stripPremium = !!tpl.premium;
  stripOcc = occ;
  const filter = $<HTMLButtonElement>('#strip-premium');
  filter.setAttribute('aria-pressed', String(stripPremium));
  $('#occ-name').textContent = occName(occ);
  const key = `${occ}:${stripPremium}`;
  if (stripCache !== key) {
    stripCache = key;
    const templates = stripPremium ? premiumTemplatesFor(occ) : premiumFirst(templatesFor(occ));
    mountTiles($('#strip'), templates);
    $('#strip-count').textContent = `${templates.length} designs`;
  }
  $$('#strip .tile').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.use === S.tpl)));
}
const DAILY = new Set(['good-morning', 'good-afternoon', 'good-evening', 'good-night', 'have-a-nice-day', 'happy-monday', 'happy-friday', 'happy-weekend', 'blessed-sunday', 'jumma-mubarak', 'miss-you', 'sending-hugs', 'cheer-up']);
const OCC_GROUPS: [string, (o: (typeof OCCASIONS)[number]) => boolean][] = [
  ['Daily wishes', (o) => DAILY.has(o.slug)],
  ['Feelings and thanks', (o) => o.kind === 'everyday' && !DAILY.has(o.slug)],
  ['Life events', (o) => o.kind === 'life'],
  ['Holidays', (o) => o.kind === 'holiday'],
];
function renderOccPop() {
  const btn = (o: (typeof OCCASIONS)[number]) => `<button data-socc="${o.slug}" aria-pressed="${o.slug === stripOcc}">${esc(occName(o.slug))}<small>${templatesFor(o.slug).length}</small></button>`;
  $('#occ-list').innerHTML = OCC_GROUPS.map(([label, test]) => `<h3 class="occ-h">${label}</h3>${OCCASIONS.filter(test).map(btn).join('')}`).join('');
}

function syncPlaybackButton() {
  const button = $('#play');
  button.innerHTML = ico(playing ? 'pause' : 'play', 18);
  button.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}
function renderChrome() {
  if (view !== 'editor') return;
  $('#undo').toggleAttribute('disabled', !undoStack.length);
  $('#redo').toggleAttribute('disabled', !redoStack.length);
  syncPlaybackButton();
  $<HTMLSelectElement>('#studio-duration').value = String(S.duration);
  syncStudioSound();
  renderPop();
  renderStrip();
  if (hudKind && cur() && !$('#hud').contains(document.activeElement)) openHud(hudKind);
  placeOverlay();
}

function setTemplate(id: string, keepText = true, recipient?: string) {
  const t = TEMPLATE_BY_ID.get(id);
  if (!t) return;
  commit();
  const prev = S;
  const occChanged = TEMPLATE_BY_ID.get(prev.tpl)?.occasion !== t.occasion;
  S = fresh(id);
  if (keepText) S.duration = prev.duration;
  if (keepText && !occChanged) {
    for (const r of ['headline', 'subline']) if (prev.ov[r]?.text != null) S.ov[r] = { text: prev.ov[r].text };
    S.extra = prev.extra;
    for (const x of prev.extra) if (prev.ov[x.id]) S.ov[x.id] = prev.ov[x.id];
    S.format = prev.format;
    S.designFormat = prev.designFormat;
    S.music = prev.music;
    S.recipient = t.premium ? prev.recipient : undefined;
  }
  const dedication = recipient ? recipientDedication(recipient) : undefined;
  if (dedication) { S.recipient = recipient; S.ov.subline = { text: dedication }; }
  S.from = prev.from;
  if (S.music !== prev.music) stopMusic();
  if (!occChanged || prev.dlvSet) { S.delivery = prev.delivery; S.dlvSet = prev.dlvSet; }
  select(null);
  restartAnim();
  refresh();
}

let qTimer = 0;
function quick() {
  scene = makeScene();
  drawEditor();
  if (inlineId) placeOverlay();
  clearTimeout(qTimer);
  qTimer = window.setTimeout(async () => { await prepare(scene); drawEditor(); save(); }, 250);
}

function bindStudio() {
  bindStage();
  bindRadial();
  bindHud();
  bindPop();
  const length = $<HTMLSelectElement>('#studio-duration');
  for (const seconds of STUDIO_SCENE_SECONDS.slice(1)) {
    length.add(new Option(`${seconds} s`, String(seconds)));
  }
  length.addEventListener('change', () => {
    const duration = studioSeconds(Number(length.value));
    if (duration === S.duration) return;
    commit();
    S.duration = duration;
    previewMotionEdit();
    void refresh();
  });
  $('#rail').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest('[data-tool]') as HTMLElement | null;
    if (b) setTool(b.dataset.tool!);
  });
  const ta = $<HTMLTextAreaElement>('#inline-ed');
  const textDialog = $<HTMLDialogElement>('#dlg-edit-text');
  $('#edit-text-done').addEventListener('click', () => endInline());
  $('#edit-text-cancel').addEventListener('click', () => endInline(false));
  textDialog.addEventListener('cancel', (e) => { e.preventDefault(); endInline(false); });
  textDialog.addEventListener('close', () => { if (!textDialog.open && inlineId) endInline(false); });
  ta.addEventListener('keydown', (e) => {
    if (!e.isComposing && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault(); endInline();
    }
  });
  const sc = $<HTMLInputElement>('#scrub');
  sc.addEventListener('pointerdown', () => (scrubbing = true));
  sc.addEventListener('input', () => {
    playing = false;
    if (musicOn) stopMusic();
    scrubT = (+sc.value / 1000) * DUR();
    scrubbing = false;
    drawEditor();
    scrubbing = true;
    renderChrome();
  });
  sc.addEventListener('change', () => (scrubbing = false));
  $('#strip').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest('[data-use]') as HTMLElement | null;
    if (!b) return;
    ev.stopPropagation();
    setTemplate(b.dataset.use!, true);
  });
  $('#strip-premium').addEventListener('click', () => { stripPremium = !stripPremium; renderStrip(); });
  $('#occ-btn').addEventListener('click', () => {
    const p = $('#occ-pop');
    if (p.hidden) { renderOccPop(); p.hidden = false; requestAnimationFrame(() => p.classList.add('on')); }
    else { p.classList.remove('on'); p.hidden = true; }
  });
  $('#occ-list').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest('[data-socc]') as HTMLElement | null;
    if (!b) return;
    const first = templatesFor(b.dataset.socc!)[0];
    $('#occ-pop').hidden = true;
    if (first) setTemplate(first.id, false);
  });
  const editorResize = new ResizeObserver(() => { if (view === 'editor') { drawEditor(); positionHud(); } });
  for (const id of ['#ed-stage', '#pop', '#hud']) editorResize.observe($(id));
  window.visualViewport?.addEventListener('resize', () => {
    if (inlineId) positionTextEditor();
    else if (view === 'editor') drawEditor();
  }, { passive: true });
  window.visualViewport?.addEventListener('scroll', () => { if (inlineId) positionTextEditor(); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (view !== 'editor') return;
    if (document.hidden) {
      if (editorFrame) cancelAnimationFrame(editorFrame);
      editorFrame = 0;
      if (playing) { scrubT = editorTime(); playing = false; syncPlaybackButton(); }
    } else drawEditor();
  });
}

/* ------------------------------------------------------------------ music */

let actx: AudioContext | null = null;
let musicNode: AudioBufferSourceNode | null = null;
let musicOn = false;
let studioMuted = false;
let timelineSound = false;
let musicRequest = 0;
let musicGain: GainNode | null = null;
function audioDeadline<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([promise, new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Audio took too long to load')), ms);
  })]).finally(() => clearTimeout(timer));
}
const loopFor = retryCache((id: string) => audioDeadline(renderLoop(id, 16), 15_000));
// Media Session metadata is best-effort for Web Audio. In particular, Android
// Chrome may not expose a notification for audio that lacks a media element.
let ownsMediaSession = false;
const audioActions = ['play', 'pause', 'stop'] as const;

function setCardMediaSession() {
  if (!navigator.mediaSession || typeof MediaMetadata === 'undefined') return;
  const session = navigator.mediaSession;
  try {
    session.metadata = new MediaMetadata({ title: 'Sound from this card', artist: 'YippeeWish' });
    session.playbackState = 'playing';
    ownsMediaSession = true;
  } catch { return; }
  const activate = (on: boolean) => {
    if (view === 'card' && rcpOpen && (!on || (!document.hidden && !soundOn))) setSound(on);
  };
  for (const name of audioActions) {
    try { session.setActionHandler(name, () => activate(name === 'play')); } catch {}
  }
}

function clearCardMediaSession() {
  if (!ownsMediaSession) return;
  ownsMediaSession = false;
  const session = navigator.mediaSession;
  try { session.playbackState = 'none'; session.metadata = null; } catch {}
  for (const name of audioActions) {
    try { session.setActionHandler(name, null); } catch {}
  }
}

function studioListenLabel() {
  return `${ico(musicOn ? 'pause' : 'play', 14)} ${musicOn ? (musicNode ? 'Stop' : 'Cancel loading') : 'Listen'}`;
}
function syncStudioSound() {
  const control = $<HTMLButtonElement>('#studio-sound');
  const ready = musicOn && Boolean(musicNode);
  const label = !S.music ? 'Choose music' : musicOn ? (ready ? 'Mute Studio sound' : 'Cancel sound loading') : 'Play Studio sound';
  control.setAttribute('aria-label', label);
  control.title = label;
  control.setAttribute('aria-pressed', String(ready));
  control.innerHTML = ico(ready ? 'volume' : musicOn ? 'pause' : 'mute', 18);
  const listen = $('#play-music');
  if (listen) listen.innerHTML = studioListenLabel();
}
function toggleStudioSound() {
  if (!S.music) { if (tool !== 'music') setTool('music'); return; }
  if (musicOn) { studioMuted = true; stopMusic(); }
  else { studioMuted = false; void startMusic(S.music, .18, false, editorTime()); }
}
function editorTime() {
  return playing ? Math.min(DUR(), (performance.now() - editorStart) / 1000) : scrubT ?? 0;
}
function playStudioSoundAt(seconds: number) {
  if (S.music && !studioMuted) { void startMusic(S.music, .18, false, seconds); timelineSound = true; }
}

function audio() {
  actx ??= new AudioContext();
  return actx;
}
/** Starts the card's music with a short fade-in. Must follow a tap or click (browser autoplay rules). */
async function startMusic(id = S.music, fade = 0.25, recipient = false, offset = 0) {
  stopMusic();
  if (!id || document.hidden) return;
  const request = musicRequest;
  musicOn = true;
  const sync = () => {
    if (recipient) syncSoundControl();
    else if (view === 'editor') syncStudioSound();
  };
  sync();
  try {
    const a = audio();
    // Call resume in the gesture itself, not after an asynchronous fetch.
    const waking = audioDeadline(a.resume(), 10_000);
    const [buf] = await Promise.all([loopFor(id), waking]);
    if (request !== musicRequest || document.hidden) return;
    if (!buf || a.state !== 'running') throw new Error('Music playback could not start');
    musicNode = a.createBufferSource();
    musicNode.buffer = buf;
    musicNode.loop = true;
    musicGain = a.createGain();
    musicGain.gain.setValueAtTime(0.0001, a.currentTime);
    musicGain.gain.exponentialRampToValueAtTime(0.9, a.currentTime + Math.max(0.05, fade));
    musicNode.connect(musicGain).connect(a.destination);
    musicNode.start(0, Math.max(0, offset) % buf.duration);
    if (recipient) setCardMediaSession();
    sync();
  } catch {
    if (request !== musicRequest || document.hidden) return;
    if (recipient) setSound(false);
    else { stopMusic(); sync(); }
    toast(recipient ? 'Sound could not play. Tap Play sound to retry.' : 'Sound could not play. Tap Listen to retry.');
  }
}

function stopMusic() {
  timelineSound = false;
  musicRequest++;
  musicOn = false;
  clearCardMediaSession();
  const n = musicNode, g = musicGain;
  musicNode = null;
  musicGain = null;
  if (view === 'editor') syncStudioSound();
  if (!n) return;
  try {
    const t = actx!.currentTime;
    g?.gain.cancelScheduledValues(t);
    g?.gain.setValueAtTime(g.gain.value, t);
    g?.gain.linearRampToValueAtTime(0, t + 0.3);
    n.stop(t + 0.32);
  } catch { try { n.stop(); } catch {} }
}
const sfx = makeSfx(() => (soundOn && !document.hidden ? actx : null));

function releasePageAudio() {
  // Drop pending starts and every playing source, including fading tracks and reveal effects.
  $<HTMLVideoElement>('#result video')?.pause();
  const ctx = actx;
  if (view === 'card' && rcpOpen) setSound(false);
  else stopMusic();
  actx = null;
  if (ctx) void ctx.close().catch(() => {});
  if (view === 'editor' && tool === 'music') renderPop(true);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releasePageAudio();
});
window.addEventListener('pagehide', releasePageAudio);

/* ---------------------------------------------------------------- exports */

let dl: any = null;
let dlTried = false;
async function downloads() {
  if (dlTried) return dl;
  dlTried = true;
  try {
    const c = (window as any).claude;
    dl = c?.use ? await Promise.race([c.use('downloads'), new Promise((r) => setTimeout(() => r(null), 4000))]) : null;
  } catch { dl = null; }
  return dl;
}

async function deliver(filename: string, blob: Blob, kind: 'image' | 'video' | 'file') {
  const d = await downloads();
  if (d) {
    try {
      await d.save({ filename, data: blob });
      toast('Saved. Check your downloads.');
      return;
    } catch (e: any) {
      if (e?.code === 'declined') { toast('Download cancelled.'); return; }
    }
  }
  // Fallback: show the file so it can be saved with right-click or long-press.
  const url = URL.createObjectURL(blob);
  const box = $('#result');
  box.innerHTML = kind === 'video' ? `<video src="${url}" controls autoplay loop playsinline></video>` : kind === 'image' ? `<img src="${url}" alt="Your card">` : '<p>Your file is ready.</p>';
  const download = document.createElement('a');
  download.href = url;
  download.download = filename;
  download.textContent = 'Download ' + filename.split('.').pop()!.toUpperCase();
  download.className = 'btn';
  box.append(download);
  $('#result-note').textContent = kind === 'file' ? '' : 'You can also save the image by right-clicking or long-pressing it.';
  const video = $<HTMLVideoElement>('video', box);
  $('#dlg-result').addEventListener('close', () => {
    video?.pause();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }, { once: true });
  openDialog('#dlg-result');
}

function progress(label: string, p: number) {
  const bar = $('#exp-bar');
  bar.hidden = p >= 1;
  $('#exp-label').textContent = label;
  $<HTMLProgressElement>('#exp-prog').value = Math.round(p * 100);
}
const tick = () => new Promise((r) => setTimeout(r, 0));

type ExportCard = { scene: Scene; signatures: Signature[]; name: string; link?: string };
const notePaper = '#fcf8f3', noteInk = '#262121', noteAccent = '#a13d37', noteRule = '#e7dedb';
const noteFont = 'Outfit, system-ui, sans-serif';
const noteTitleFont = 'Fraunces, Outfit, system-ui, sans-serif';
async function prepareExport({ scene, signatures }: ExportCard) {
  const tasks: Promise<unknown>[] = [prepare(scene)];
  if (signatures.length && 'fonts' in document) {
    tasks.push(document.fonts.load('400 24px Fraunces', 'Wishes for you'));
    tasks.push(document.fonts.load('400 16px Outfit', signatures.map(({ message }) => message).join(' ').slice(0, 120)));
  }
  await Promise.allSettled(tasks);
}
type NoteBlock = { name: string; lines: string[]; continued: boolean };
type NoteSheet = { blocks: NoteBlock[]; lines: number };

function exportCanvas(w: number, h: number) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  return cv;
}

function canvasPNG(cv: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => cv.toBlob((b) => b ? resolve(b) : reject(new Error('Could not render the paper')), 'image/png'));
}

function wraps(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  const glyphs = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.split(/[\t ]+/).filter(Boolean)) {
      if (line && ctx.measureText(line + ' ' + word).width <= maxWidth) { line += ' ' + word; continue; }
      if (line) { lines.push(line); line = ''; }
      for (const { segment } of glyphs?.segment(word) ?? Array.from(word, (segment) => ({ segment }))) {
        if (line && ctx.measureText(line + segment).width > maxWidth) { lines.push(line); line = ''; }
        line += segment;
      }
    }
    lines.push(line);
  }
  return lines;
}

function noteMetrics(w: number, h: number) {
  const unit = Math.min(w, h);
  const pad = Math.round(unit * .085), top = Math.round(unit * .235), bottom = Math.round(unit * .09);
  const font = Math.max(12, Math.round(unit * .043)), line = Math.ceil(font * 1.36), nameHeight = Math.ceil(line * 1.35);
  return { pad, top, bottom, font, line, nameHeight, gap: Math.round(line * .52) };
}

function noteSheets(notes: Signature[], w: number, h: number): NoteSheet[] {
  if (!notes.length) return [];
  const ctx = exportCanvas(1, 1).getContext('2d')!;
  const { pad, top, bottom, font, line, nameHeight, gap } = noteMetrics(w, h);
  ctx.font = `${font}px ${noteFont}`;
  const result: NoteSheet[] = [];
  let sheet: NoteSheet = { blocks: [], lines: 0 }, y = top;
  const advance = () => { if (sheet.blocks.length) result.push(sheet); sheet = { blocks: [], lines: 0 }; y = top; };
  for (const note of notes) {
    const paragraphs = wraps(ctx, note.message, w - 2 * pad);
    let continued = false, offset = 0;
    while (offset < paragraphs.length) {
      const room = Math.floor((h - bottom - y - nameHeight - gap) / line);
      if (sheet.blocks.length && (room < 2 || (!continued && room < paragraphs.length && paragraphs.length - room < 2))) { advance(); continue; }
      const lines = paragraphs.slice(offset, offset + Math.max(1, room));
      sheet.blocks.push({ name: note.name, lines, continued });
      sheet.lines += lines.length;
      y += nameHeight + line * lines.length + gap;
      offset += lines.length;
      continued = true;
      if (offset < paragraphs.length) advance();
    }
  }
  advance();
  return result;
}

function drawNoteSheet(ctx: CanvasRenderingContext2D, sheet: NoteSheet, index: number, total: number,
  w = ctx.canvas.width, h = ctx.canvas.height) {
  const { pad, top, bottom, font, line, nameHeight, gap } = noteMetrics(w, h);
  ctx.save();
  ctx.scale(ctx.canvas.width / w, ctx.canvas.height / h);
  ctx.fillStyle = notePaper; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = noteRule; ctx.lineWidth = Math.max(1, pad / 24);
  ctx.strokeRect(pad * .45, pad * .45, w - pad * .9, h - pad * .9);
  ctx.textBaseline = 'top';
  ctx.fillStyle = noteAccent; ctx.font = `600 ${Math.round(font * .63)}px ${noteFont}`;
  ctx.fillText('S I G N E D   W I T H   L O V E', pad, pad * .9);
  ctx.fillStyle = noteInk; ctx.font = `italic ${Math.round(font * 1.52)}px ${noteTitleFont}`;
  ctx.fillText('Wishes for you', pad, pad + font * .9, w - 2 * pad);
  let y = top;
  for (const block of sheet.blocks) {
    ctx.fillStyle = noteAccent;
    ctx.font = `600 ${Math.round(font * .8)}px ${noteFont}`;
    ctx.fillText(block.name + (block.continued ? ' · continued' : ''), pad, y, w - pad * 2);
    y += nameHeight;
    ctx.fillStyle = noteInk; ctx.font = `${font}px ${noteFont}`;
    for (const text of block.lines) { ctx.fillText(text, pad, y); y += line; }
    y += gap;
  }
  ctx.fillStyle = noteAccent; ctx.font = `600 ${Math.round(font * .65)}px ${noteFont}`;
  ctx.fillText(`${String(index + 1).padStart(2, '0')}  /  ${String(total).padStart(2, '0')}`, pad, h - bottom * .82);
  ctx.restore();
}

async function exportPNG({ scene: s, signatures, name }: ExportCard) {
  await prepareExport({ scene: s, signatures, name });
  if (signatures.length) {
    // Set signature pages behind the card in reading order, adapting the
    // contact sheet to remain below Safari's canvas area/dimension limits.
    const w = 620, h = 850, gap = 20;
    const pages = noteSheets(signatures, w, h);
    const count = pages.length + 1;
    const cols = count <= 3 ? 1 : Math.min(4, Math.ceil(Math.sqrt(count)));
    const rows = Math.ceil(count / cols);
    const fullW = w * cols + gap * (cols + 1), fullH = h * rows + gap * (rows + 1);
    const ratio = Math.min(1.45, 7800 / fullW, 7800 / fullH, Math.sqrt(12_000_000 / (fullW * fullH)));
    const cv = exportCanvas(Math.floor(fullW * ratio), Math.floor(fullH * ratio));
    const ctx = cv.getContext('2d')!;
    ctx.scale(ratio, ratio);
    ctx.fillStyle = noteRule; ctx.fillRect(0, 0, fullW, fullH);
    ctx.fillStyle = notePaper; ctx.fillRect(gap, gap, w, h);
    const k = Math.min(w / s.w, h / s.h);
    const art = exportCanvas(Math.ceil(s.w * k * ratio), Math.ceil(s.h * k * ratio));
    renderScene(art.getContext('2d')!, s, { t: Infinity, scale: k * ratio, assets, stillLayeredEffects: true });
    ctx.drawImage(art, gap + (w - s.w * k) / 2, gap + (h - s.h * k) / 2, s.w * k, s.h * k);
    const sheetCanvas = exportCanvas(Math.round(w * ratio), Math.round(h * ratio));
    const sheetCtx = sheetCanvas.getContext('2d')!;
    pages.forEach((page, i) => {
      drawNoteSheet(sheetCtx, page, i, pages.length, w, h);
      const pageIndex = i + 1;
      ctx.drawImage(sheetCanvas, gap + (pageIndex % cols) * (w + gap), gap + Math.floor(pageIndex / cols) * (h + gap), w, h);
    });
    await deliver(`${name}.png`, await canvasPNG(cv), 'image');
    return;
  }
  const k = 1600 / Math.max(s.w, s.h);
  const cv = exportCanvas(Math.round(s.w * k), Math.round(s.h * k));
  renderScene(cv.getContext('2d')!, s, { t: Infinity, scale: k, assets, stillLayeredEffects: true });
  await deliver(`${name}.png`, await canvasPNG(cv), 'image');
}

async function exportPDF({ scene: s, signatures, name, link }: ExportCard) {
  await prepareExport({ scene: s, signatures, name });
  const k = 2100 / Math.max(s.w, s.h);
  const cv = exportCanvas(Math.round(s.w * k), Math.round(s.h * k));
  renderScene(cv.getContext('2d')!, s, { t: Infinity, scale: k, assets, stillLayeredEffects: true });
  const pdf = await PDFDocument.create();
  pdf.setTitle('Greeting card');
  pdf.setCreator('YippeeWish (free)');
  const img = await pdf.embedPng(await (await canvasPNG(cv)).arrayBuffer());
  const long = 7 * 72, short = (7 * 72 * Math.min(s.w, s.h)) / Math.max(s.w, s.h);
  const [pw, ph] = s.w >= s.h ? [long, short] : [short, long];
  const page = pdf.addPage([pw, ph]);
  page.drawImage(img, { x: 0, y: 0, width: pw, height: ph });
  const sheets = noteSheets(signatures, 840, 1176);
  const notePage = exportCanvas(840, 1176);
  for (const [i, sheet] of sheets.entries()) {
    drawNoteSheet(notePage.getContext('2d')!, sheet, i, sheets.length);
    const paper = pdf.addPage([360, 504]);
    const artwork = await pdf.embedPng(await (await canvasPNG(notePage)).arrayBuffer());
    paper.drawImage(artwork, { x: 0, y: 0, width: 360, height: 504 });
  }
  if (link) {
    const qr = await makeQr(link);
    const back = pdf.addPage([pw, ph]);
    const q = await pdf.embedPng(qr);
    back.drawImage(q, { x: pw / 2 - 54, y: ph / 2 - 54, width: 108, height: 108 });
  }
  const bytes = await pdf.save();
  await deliver(`${name}.pdf`, new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'file');
}

async function exportGIF({ scene: s, signatures, name }: ExportCard) {
  await prepareExport({ scene: s, signatures, name });
  const k = (signatures.length ? 590 : 420) / Math.max(s.w, s.h);
  const w = Math.round(s.w * k), h = Math.round(s.h * k);
  const cv = exportCanvas(w, h);
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const fps = 15, dur = sceneSeconds(s.duration), n = Math.max(1, Math.ceil(fps * dur));
  const notes = noteSheets(signatures, w, h);
  const gif = GIFEncoder();
  const frame = (delay: number) => {
    const data = ctx.getImageData(0, 0, w, h).data;
    const pal = quantize(data, 256);
    gif.writeFrame(applyPalette(data, pal), w, h, { palette: pal, delay });
  };
  for (let i = 0; i < n; i++) {
    renderScene(ctx, s, { t: i / fps, scale: k, assets });
    frame(gifFrameDelayMs(i, fps, dur));
    if (i % 3 === 0) { progress(`Creating your GIF… ${Math.round((i / (n + notes.length)) * 100)}%`, i / (n + notes.length)); await tick(); }
  }
  for (const [i, note] of notes.entries()) {
    drawNoteSheet(ctx, note, i, notes.length);
    frame(Math.round(Math.min(13, Math.max(3.6, 1.6 + note.lines * .75)) * 1000));
  }
  gif.finish();
  progress('', 1);
  await deliver(`${name}.gif`, new Blob([gif.bytes() as BlobPart], { type: 'image/gif' }), 'image');
}

class MP4SoundError extends Error {}
async function exportMP4({ scene: s, signatures, name }: ExportCard, silent = false) {
  await prepareExport({ scene: s, signatures, name });
  const duration = sceneSeconds(s.duration);
  const { longEdge, fps } = mp4Profile(duration);
  const k = longEdge / Math.max(s.w, s.h);
  const w = Math.round((s.w * k) / 2) * 2, h = Math.round((s.h * k) / 2) * 2;
  if (!(await canEncodeVideo('avc', { width: w, height: h }).catch(() => false))) {
    toast("This browser can't make MP4. Try Chrome, Edge or Safari 17+, or choose GIF.");
    return;
  }
  const cv = exportCanvas(w, h);
  const ctx = cv.getContext('2d')!;
  const n = Math.max(1, Math.round(fps * duration)), dur = n / fps;
  // A held encoded frame preserves each note sheet without spending RAM/CPU
  // on thirty identical frames per second. Keep the original soundtrack.
  const sheets = noteSheets(signatures, w, h);
  const hold = sheets.map((sheet) => Math.min(13, Math.max(3.6, 1.6 + sheet.lines * .75)));
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const video = new CanvasSource(cv, { codec: 'avc', bitrate: QUALITY_HIGH });
  output.addVideoTrack(video, { frameRate: fps });
  let audio: AudioBufferSource | null = null;
  let audioBuf: AudioBuffer | null = null;
  if (s.music && !silent) {
    audioBuf = await renderTrack(s.music, dur).catch(() => null);
    if (!audioBuf) throw new MP4SoundError('The soundtrack could not load. Try again, or choose Download MP4 without sound.');
    const codec = (await canEncodeAudio('aac').catch(() => false)) ? 'aac' : (await canEncodeAudio('opus').catch(() => false)) ? 'opus' : null;
    if (!codec) throw new MP4SoundError('This browser cannot encode MP4 sound. Try another browser, or choose Download MP4 without sound.');
    audio = new AudioBufferSource({ codec, bitrate: QUALITY_MEDIUM });
    output.addAudioTrack(audio);
  }
  await output.start();
  for (let i = 0; i < n; i++) {
    renderScene(ctx, s, { t: i / fps, scale: k, assets });
    await video.add(i / fps, 1 / fps);
    if (i % 4 === 0) { progress(`Creating your video… ${Math.round((i / (n + sheets.length)) * 100)}%`, i / (n + sheets.length)); await tick(); }
  }
  let at = dur;
  for (let i = 0; i < sheets.length; i++) {
    drawNoteSheet(ctx, sheets[i], i, sheets.length);
    await video.add(at, hold[i], { keyFrame: true });
    at += hold[i];
  }
  video.close();
  if (audio && audioBuf) { await audio.add(audioBuf); audio.close(); }
  await output.finalize();
  progress('', 1);
  const buf = (output.target as BufferTarget).buffer!;
  await deliver(`${name}.mp4`, new Blob([buf], { type: 'video/mp4' }), 'video');
}

let exportTarget: ExportCard | null = null;
let isExporting = false;
function openDownloads(target: ExportCard | null = null) {
  if (isExporting) { toast('An export is already running.'); return; }
  if (view === 'editor' && musicOn) stopMusic();
  exportTarget = target;
  const length = sceneSeconds(target ? target.scene.duration : S.duration);
  const detail = target?.signatures.length
    ? 'Signed wishes appear after the animation in video and GIF.'
    : 'Made on your device. No watermark.';
  $('#download-note').textContent = `${length}-second animation. ${detail}${length >= 20 ? ' Longer clips can take a little while to export. MP4 uses up to 1080 pixels on its long edge.' : ''}`;
  $('#mp4-silent').hidden = true;
  $('#vid-fmt-label').hidden = !!target;
  $('#print-qr-option').hidden = !target?.link;
  $<HTMLInputElement>('#print-with-qr').checked = false;
  openDialog('#dlg-dl');
}
async function runExport(kind: string, fmt: FormatId) {
  if (isExporting) return;
  const target = exportTarget;
  if (!target) removeLinks();
  const silent = kind === 'mp4-silent';
  if (silent) kind = 'mp4';
  const animated = kind === 'mp4' || kind === 'gif';
  if (animated && view === 'editor' && playing) {
    scrubT = editorTime();
    playing = false;
    cancelAnimationFrame(editorFrame);
    editorFrame = 0;
    syncPlaybackButton();
  }
  const card: ExportCard = target
    ? { ...target, link: kind === 'pdf' && $<HTMLInputElement>('#print-with-qr').checked ? target.link : undefined }
    : { scene: animated ? makeScene(S, fmt) : makeScene(), signatures: [], name: `yippeewish-${S.tpl}${kind === 'png' || kind === 'pdf' ? '' : '-' + fmt}` };
  closeDialogs();
  isExporting = true;
  progress(`Creating your ${kind.toUpperCase()}…`, 0);
  try {
    if (kind === 'png') await exportPNG(card);
    if (kind === 'pdf') await exportPDF(card);
    if (kind === 'gif') await exportGIF(card);
    if (kind === 'mp4') await exportMP4(card, silent);
  } catch (e) {
    if (e instanceof MP4SoundError) {
      $('#download-note').textContent = e.message;
      $('#mp4-silent').hidden = false;
      openDialog('#dlg-dl');
      $('#download-note').focus();
    } else {
      console.error(e);
      toast(`${kind.toUpperCase()} didn’t work in this browser. Try PNG or PDF instead.`);
    }
  } finally { progress('', 1); isExporting = false; }
}

/* -------------------------------------------------------------- send flow */

/* ------------------------------------------------------------ link guard */
// Owner decision: cards carry no web links at all, not even as text.
/** Removes links from every text on the card. Returns how many were removed. */
function removeLinks(): number {
  let n = 0;
  for (const e of scene.elements) {
    if (e.type !== 'text') continue;
    const { text, removed } = stripLinks(S.ov[e.id]?.text ?? e.text);
    if (!removed.length) continue;
    if (!n) commit();
    n += removed.length;
    (S.ov[e.id] ??= {}).text = text;
  }
  if (n) refresh();
  return n;
}

let issued: { url: string; qr: string; scene: Scene; manageUrl: string; expiresAt: number; snapshot: string } | null = null;
let groupIssued: { invite: string; manage: string; snapshot: string } | null = null;
const makeQr = (url: string) => QRCode.toDataURL(url, { margin: 4, width: 512, errorCorrectionLevel: 'M' });
const shareStatus = (msg: string, group = false) => { $(group ? '#group-share-status' : '#card-share-status').textContent = msg; };

function setShareResult() {
  $('#group-share-result').hidden = !groupIssued;
  if (groupIssued) {
    $<HTMLInputElement>('#group-invite-link').value = groupIssued.invite;
    $<HTMLInputElement>('#group-manage-link').value = groupIssued.manage;
    $<HTMLAnchorElement>('#open-group-manage').href = groupIssued.manage;
  } else {
    $<HTMLInputElement>('#group-invite-link').value = '';
    $<HTMLInputElement>('#group-manage-link').value = '';
    $<HTMLAnchorElement>('#open-group-manage').removeAttribute('href');
  }
  $('#card-share-result').hidden = !issued;
  if (!issued) return;
  $<HTMLInputElement>('#card-share-link').value = issued.url;
  $<HTMLInputElement>('#card-manage-link').value = issued.manageUrl;
  $<HTMLAnchorElement>('#open-card-link').href = issued.url;
  $<HTMLImageElement>('#qr-img').src = issued.qr;
  $('[data-act=native-card-share]').hidden = !navigator.share;
  $('#card-link-expiry').textContent = 'Available until ' + new Date(issued.expiresAt).toLocaleDateString(undefined, { dateStyle: 'long' }) + '.';
}

function openSend() {
  if (removeLinks()) toast("Links and e-mail addresses were taken out of your card. Undo brings them back, but they can't be sent.");
  $<HTMLInputElement>('#opt-from').value = S.from ?? '';
  $('#send-dlv').textContent = REVEALS.find((r) => r.id === S.delivery.kind)!.label;
  shareStatus('');
  shareStatus('', true);
  refreshShareResult();
  $<HTMLDetailsElement>('#send-group-options').open = !!groupIssued;
  openDialog('#dlg-send');
}

const shareSnapshot = () => JSON.stringify([S, $<HTMLInputElement>('#opt-date').value]);
function refreshShareResult() {
  const snapshot = shareSnapshot();
  if (issued?.snapshot !== snapshot) issued = null;
  if (groupIssued?.snapshot !== snapshot) groupIssued = null;
  setShareResult();
}
$('#opt-date').addEventListener('change', () => { refreshShareResult(); shareStatus(''); shareStatus('', true); });

async function prepareShareScene(s: Scene) {
  const photos = new Map<string, string>();
  for (const el of s.elements) {
    if (el.type !== 'sticker' && el.type !== 'image') continue;
    if (BUNDLED_ART.test(el.src)) { el.src = '/' + el.src.replace(/^\//, ''); continue; }
    if (el.type !== 'image' || !el.src.startsWith('blob:')) throw new Error("This card contains an image that can't be shared.");
    if (!photos.has(el.src)) {
      if (photos.size >= MAX_PHOTOS) throw new Error('For a shareable link, use up to four photos.');
      const img = new Image();
      img.src = el.src;
      await img.decode();
      const k = Math.min(1, MAX_PHOTO_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k));
      cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      const ctx = cv.getContext('2d', { alpha: false })!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      photos.set(el.src, cv.toDataURL('image/jpeg', 0.82));
    }
    el.src = photos.get(el.src)!;
  }
  return s;
}

async function createCardLink(group = false) {
  const button = $<HTMLButtonElement>('#create-card-link');
  const groupButton = $<HTMLButtonElement>('#create-group-link');
  if (button.disabled || groupButton.disabled) return;
  removeLinks();
  const snapshot = shareSnapshot();
  if ((group ? groupIssued : issued)?.snapshot === snapshot) {
    setShareResult();
    shareStatus(group ? 'Your signing link is ready.' : 'Your recipient link is ready.', group);
    return;
  }
  if (group) groupIssued = null; else issued = null;
  setShareResult();
  const date = $<HTMLInputElement>('#opt-date');
  const fromInput = $<HTMLInputElement>('#opt-from');
  button.disabled = groupButton.disabled = date.disabled = fromInput.disabled = true;
  shareStatus(group ? 'Creating a signing link…' : 'Creating a recipient link…', group);
  try {
    const opensAt = date.value ? new Date(date.value + 'T00:00:00').getTime() : undefined;
    const card: SharedCard = { version: 1, scene: structuredClone(makeScene()), occasion: TEMPLATE_BY_ID.get(S.tpl)!.occasion,
      palette: S.palette, delivery: structuredClone(S.delivery), from: stripLinks(S.from ?? '').text.trim().slice(0, 40) };
    await prepareShareScene(card.scene);
    const photos = [...new Set(card.scene.elements.flatMap((el) => el.type === 'image' && el.src.startsWith('data:image/jpeg;') ? [el.src] : []))];
    const photoProofs: string[] = [];
    // Validate one photo per request to keep each Worker invocation bounded.
    for (const [i, photo] of photos.entries()) {
      shareStatus('Checking photo ' + (i + 1) + ' of ' + photos.length + '…', group);
      if (photo.length > 420_000) throw new Error('A photo is too large to share. Try a smaller image.');
      const checked = await fetch('/api/cards/photo-check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ photo }) });
      const result = await checked.json().catch(() => ({}));
      if (!checked.ok || typeof result.proof !== 'string') throw new Error(checked.status === 400
        ? 'A photo could not be shared. Use an image without a QR code.'
        : checked.status === 429 ? 'Too many attempts. Wait a minute and try again.'
        : 'Could not check the photo right now. Wait a moment, then try creating the link again.');
      photoProofs.push(result.proof);
    }
    shareStatus('Creating a link…', group);
    const body = JSON.stringify({ card, opensAt, group, ...(photoProofs.length ? { photoProofs } : {}), ...(group ? { showOnInvite: true } : {}) });
    if (new TextEncoder().encode(body).byteLength > MAX_CARD_BYTES) throw new Error('This card is too large to share. Try fewer photos.');
    let response: Response;
    try { response = await fetch('/api/cards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); }
    catch { throw new Error('Could not reach YippeeWish. Check your connection and try again.'); }
    if (!response.ok) {
      const errors: Record<number, string> = {
        400: 'This card could not be shared. Check for links or QR codes on the card or try fewer photos.',
        413: 'This card is too large to share. Try fewer photos.',
        429: 'Too many attempts. Wait a minute and try again.',
        503: 'Link sharing is temporarily unavailable. You can still download your card.',
      };
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error === 'date' ? 'Choose an opening date within the next two years.'
        : error.error === 'photo_proof' ? 'The photo checks expired. Try creating the link again. If this repeats, reload the editor.'
        : errors[response.status] ?? 'Could not create the link. Please try again.');
    }
    const data = await response.json();
    if (group) {
      const { inviteId, organizerId, organizerToken } = data;
      if (![inviteId, organizerId, organizerToken].every((v) => typeof v === 'string' && CARD_ID.test(v))) throw new Error('Could not read the group links.');
      groupIssued = { invite: inviteUrl(inviteId, location.origin), manage: groupOrganizerUrl(organizerId, organizerToken, location.origin), snapshot };
      setShareResult();
      shareStatus('The signing link is ready. Keep the organizer link private.', true);
      return;
    }
    const { id, deleteToken, expiresAt } = data;
    if (!CARD_ID.test(id) || !CARD_ID.test(deleteToken) || !Number.isFinite(expiresAt)) throw new Error('Could not read the new link.');
    const url = cardUrl(id, location.origin);
    issued = { url, manageUrl: url + '#manage=' + deleteToken, expiresAt, qr: await makeQr(url), scene: card.scene, snapshot };
    setShareResult();
    shareStatus('Your link is ready. Changes to the draft won’t change this shared version.');
  } catch (error) {
    shareStatus(error instanceof Error ? error.message : 'Could not create your link.', group);
  } finally {
    button.disabled = groupButton.disabled = fromInput.disabled = date.disabled = false;
  }
}

async function copyField(selector: string) {
  const field = $<HTMLInputElement>(selector);
  if (!field.value) return;
  const group = selector.startsWith('#group-');
  try { await navigator.clipboard.writeText(field.value); shareStatus('Link copied.', group); }
  catch { field.focus(); field.select(); shareStatus('Copy the selected link.', group); }
}
async function nativeCardShare(url: string) {
  if (navigator.share) {
    try { await navigator.share({ title: rt('A card for you'), url }); return; }
    catch (error) { if ((error as Error).name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast(rt('Link copied.')); }
  catch { if (!sharedPage) await copyField('#card-share-link'); else toast(rt('Copy the card link from your address bar.')); }
}

type IncomingOpts = { retry?: boolean; manage?: boolean; date?: Date };
let activeRecipientStatus: { title: string; msg: string; opts: IncomingOpts } | null = null;

function incomingStatus(title: string, msg: string, opts: IncomingOpts = {}) {
  activeRecipientStatus = { title, msg, opts };
  $('#rcp-title').textContent = rt(title);
  $('#rcp-hint').hidden = true;
  $('#rcp-stage').hidden = true;
  $('#rcp-how').hidden = true;
  $('#rcp-soundtrack').hidden = true;
  $('#rcp-sound').hidden = true;
  $('#rcp-after').hidden = true;
  $('#rcp-sealed').hidden = true;
  $('#rcp-status').hidden = false;
  $('#rcp-status-text').textContent = rt(msg);
  $('[data-act=card-retry]').hidden = !opts.retry;
  $('[data-act=card-delete]').hidden = !opts.manage;
  const date = $<HTMLTimeElement>('#rcp-locked-date');
  date.hidden = !opts.date;
  date.textContent = opts.date ? recipientDate(opts.date, recipientLocale) : '';
  date.dateTime = opts.date?.toISOString() ?? '';
}

async function loadIncoming() {
  clearTimeout(incomingTimer);
  if (!CARD_ID.test(incomingId)) { incomingStatus('Card not found', 'Check the link and try again.'); return; }
  if (managementToken) {
    if (!CARD_ID.test(managementToken)) { incomingStatus('Invalid management link', 'Check that you copied the whole link.'); return; }
    incomingStatus('Manage your card', 'Disabling this link also stops its QR code from opening the card.', { manage: true });
    return;
  }
  incomingStatus('Opening your card…', 'One moment.');
  try {
    const r = await fetch('/api/cards/' + incomingId);
    if (r.status === 404) { incomingStatus('This card is no longer available', 'The sender may have disabled it, or the link may have expired.'); return; }
    if (!r.ok) throw new Error();
    const body = await r.json();
    if (body.locked) {
      const date = new Date(body.opensAt);
      incomingStatus('You have a card waiting', 'You can open it on:', { date });
      incomingTimer = window.setTimeout(() => void loadIncoming(), Math.max(500, Math.min(60_000, +date - Date.now())));
      return;
    }
    if (body.card?.version !== 1) throw new Error();
    incomingCard = body.card;
    incomingSignatures = Array.isArray(body.signatures) ? body.signatures : [];
    await showRecipient();
  } catch { incomingStatus('Could not open this card', 'Check your connection and try again.', { retry: true }); }
}

async function deleteIncoming(btn: HTMLButtonElement) {
  if (!CARD_ID.test(incomingId) || !CARD_ID.test(managementToken) || !confirm(rt('Disable this link and its QR code permanently?'))) return;
  btn.disabled = true;
  try {
    const r = await fetch('/api/cards/' + incomingId, { method: 'DELETE', headers: { Authorization: 'Bearer ' + managementToken } });
    if (r.status === 404) { incomingStatus('Could not disable this card', 'This link is unavailable or the management link is invalid.'); return; }
    if (!r.ok) throw new Error();
    history.replaceState(null, '', location.pathname + location.search);
    incomingStatus('Link disabled', 'The card and its QR code can no longer be opened.');
  } catch { incomingStatus('Could not disable this card', 'Check your connection and try again.', { manage: true }); }
  finally { btn.disabled = false; }
}

function icsFor(dateStr: string, name: string) {
  const d = dateStr.replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//YippeeWish//Free cards//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@${SITE_HOST}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, 'RRULE:FREQ=YEARLY', `SUMMARY:${name.replace(/[,;\\]/g, ' ')}: send a free card`, `DESCRIPTION:Make a free card at ${SITE_URL}/`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Card reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

/* --------------------------------------------------------- recipient view */

let rcpRaf = 0;
let rcpRun: RevealRun | null = null;
let rcpOpen = false;
let rcpScene: Scene | null = null;
let rcpToken = 0;
let soundOn = true;
let clearOpeningGesture: (() => void) | undefined;
function openingGuide(d: Delivery, available: boolean) {
  const style = revealOption(d.kind);
  const gesture = style.gesture;
  const stage = $('#rcp-stage');
  const hit = $<HTMLButtonElement>('#rv-hit');
  const how = $('#rcp-how');
  renderRecipientGesture(d);
  $('#rcp-gesture-icon').innerHTML = gestureIcon(gesture);
  $('#rv-gesture-marker').innerHTML = gestureIcon(gesture);
  $('#rv-gesture-marker').hidden = !available;
  stage.dataset.gesture = gesture;
  how.hidden = !available;
  hit.classList.toggle('pass', gesture === 'scratch');
  hit.setAttribute('aria-describedby', 'rcp-hint');
  clearOpeningGesture?.();
  clearOpeningGesture = undefined;
  if (!available) return;
  clearOpeningGesture = bindOpeningGesture(hit, gesture, (value) => {
    stage.style.setProperty('--opening-progress', String(value));
    rcpRun?.seek?.(value);
  }, () => { void openCard(); });
}
function renderRecipientGesture(d: Delivery) {
  const style = revealOption(d.kind);
  const copy = recipientOpening(recipientLocale, style);
  $('#rcp-hint').textContent = copy.hint;
  $('#rcp-method').textContent = copy.label;
  $('#rcp-direct').textContent = rt(style.gesture === 'tap' ? 'Open card' : 'Open without gesture');
  $('#rv-hit').setAttribute('aria-label', rt('Open your card'));
}
function renderRecipientHeading(occ: string) {
  const from = senderName();
  $('#rcp-eyebrow').textContent = recipientLocale === 'ru' ? 'Открытка' : `${sharedPage ? '' : 'Preview · '}${occName(occ)} card`;
  $('#rcp-title').textContent = from ? recipientLocale === 'ru' ? `Вам открытка от ${from}` : `${from} sent you a card` : rt("You've got a card");
  $('#rcp-make').textContent = from ? recipientLocale === 'ru' ? 'Отправить открытку в ответ' : `Send ${from} a card back` : rt('Make your own free card');
}
const staticRecipientText: Array<[string, string]> = [
  ['#cta', 'Make your own free card'], ['#rcp-status a', 'Make a free card'],
  ['.top nav [data-to=templates]', 'Templates'], ['.top nav [data-to=write]', 'Message ideas'],
  ['.top nav [data-go=editor]', 'Studio'], ['.top nav [data-go=card]', 'Recipient view'],
  ['[data-act=card-retry]', 'Try again'], ['[data-act=card-delete]', 'Disable this link'],
  ['#rcp-soundtrack span', 'Sound from this card'], ['#rcp-signatures .eyebrow', 'Signed with love'],
  ['#rcp-signatures h2', 'Wishes for you'], ['[data-act=rcp-download]', 'Download card'],
  ['[data-act=rcp-thanks]', 'Say thank you'], ['#rcp-credit', 'Free cards by YippeeWish, no signup.'],
  ['[data-act=report]', 'Report this card'], ['#dlg-thanks h2', 'Say thank you'],
  ['#dlg-thanks .hint', "Pick a note or write your own, then send it in the app you use. We don't see or keep it."],
  ['#dlg-thanks label', 'Your thank-you note'], ['#thx-share', 'Send'], ['[data-act=thx-copy]', 'Copy'],
  ['#dlg-report h2', 'Report this card'], ['#rcp-report-reason', 'Reason'], ['[data-act=report-send]', 'Send report'],
];
const reportOptions = ['Spam or scam', 'Harassment or hate', 'Sexual content', 'Violence or harm', 'Copyright', 'Something else'];

function applySharedRecipientLocale() {
  document.documentElement.lang = recipientLocale;
  document.title = rt('A card for you') + ' · YippeeWish';
  $('#rcp-language-label').textContent = recipientLocale === 'ru' ? 'Язык' : 'Language';
  $<HTMLSelectElement>('#rcp-language-select').value = recipientLocale;
  // Control icons are inserted by the shared shell; update only the label text node.
  for (const [selector, label] of staticRecipientText) {
    const node = $(selector);
    const t = [...node.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim());
    if (t) t.textContent = ' ' + rt(label);
    else node.append(document.createTextNode(rt(label)));
  }
  for (const [selector, label] of [['[data-act=rcp-replay]', 'Open it again'], ['[data-act=rcp-share]', 'Share'], ['#dlg-thanks [data-close]', 'Close'], ['#dlg-report [data-close]', 'Close']]) {
    $(selector).setAttribute('aria-label', rt(label));
    $(selector).title = rt(label);
  }
  $('.top nav').setAttribute('aria-label', rt('Main'));
  $('.top .logo').setAttribute('aria-label', rt('YippeeWish home'));
  $<HTMLElement>('#rcp-signatures').setAttribute('aria-label', rt('Messages from the group'));
  $$<HTMLOptionElement>('#report-reason option').forEach((item, index) => { item.textContent = rt(reportOptions[index]); });
  syncSoundControl();
  if (activeRecipientStatus) {
    const { title, msg, opts } = activeRecipientStatus;
    incomingStatus(title, msg, opts);
  } else if (incomingCard) {
    renderRecipientHeading(incomingCard.occasion);
    renderRecipientGesture(incomingCard.delivery);
    if (rcpOpen && rcpScene) setRecipientArtLabel(rcpScene, incomingCard.occasion);
    if ($('#rcp-live').textContent) $('#rcp-live').textContent = rt('Your card is open.');
  }
}
const senderName = () => (incomingCard?.from ?? S.from ?? '').trim().slice(0, 40);
const cardText = (s: Scene) => s.elements.filter((e): e is TextEl => e.type === 'text').map((e) => e.text.trim()).filter(Boolean).join('. ');
function setRecipientArtLabel(s: Scene, occ: string) {
  const text = cardText(s);
  $('#rcp-card').setAttribute('aria-label', text ? `${rt('Your card')}: ${text}` : recipientLocale === 'ru' ? rt('Your card') : `Your card: ${occName(occ)}`);
}
function burstColors() {
  const p = PALETTE_BY_ID.get(incomingCard?.palette ?? S.palette);
  return [p?.accent ?? '#e8615a', '#e8615a', '#f6d35b', '#ffffff', '#2f7fbf', '#3f8f6b', '#d94f70', '#f2a541'];
}

async function showRecipient() {
  activeRecipientStatus = null;
  const token = ++rcpToken;
  clearOpeningGesture?.();
  clearOpeningGesture = undefined;
  $('#rcp-how').hidden = true;
  $('#rv-gesture-marker').hidden = true;
  $('#rcp-status').hidden = true;
  const notes = $('#rcp-signatures-list');
  notes.replaceChildren();
  for (const signature of incomingSignatures) {
    const li = document.createElement('li'), name = document.createElement('cite'), message = document.createElement('blockquote');
    name.textContent = signature.name;
    message.textContent = signature.message;
    message.dir = name.dir = 'auto';
    li.append(message, name);
    notes.append(li);
  }
  $('#rcp-signatures').hidden = !incomingSignatures.length;
  $('[data-act=rcp-share]').hidden = !sharedPage;
  $('[data-act=report]').hidden = !sharedPage;
  stopMusic();
  $('#rcp-soundtrack').hidden = true;
  $('#rcp-sound').hidden = true;
  cancelAnimationFrame(rcpRaf);
  rcpRun?.destroy();
  rcpRun = null;
  rcpOpen = false;
  const head = $('#rcp-head');
  gsap.killTweensOf(head);
  gsap.set(head, { clearProps: 'all' });
  const after = $('#rcp-after');
  after.hidden = true;
  const stage = $('#rcp-stage');
  const hit = $<HTMLButtonElement>('#rv-hit');
  const card = $('#rcp-card');
  gsap.killTweensOf(card);
  gsap.set(card, { clearProps: 'all' });
  card.classList.remove('lit');
  const from = senderName();
  const occ = incomingCard?.occasion ?? TEMPLATE_BY_ID.get(S.tpl)!.occasion;
  const D = incomingCard?.delivery ?? S.delivery;
  renderRecipientHeading(occ);
  openingGuide(D, false);
  $('#rcp-live').textContent = '';
  stage.classList.add('loading');
  hit.hidden = false;
  hit.disabled = true;
  const s = incomingCard?.scene ?? makeScene();
  // Match what recipients can see without modifying the current draft or Undo.
  if (!sharedPage) for (const el of s.elements) if (el.type === 'text') el.text = stripLinks(el.text).text;
  rcpScene = s;
  const cv = $<HTMLCanvasElement>('#rcp-cv');
  const maxW = Math.min(innerWidth - 32, 460);
  const maxH = Math.max(245, Math.min(580, innerHeight - 305));
  const scale = fitCanvas(cv, s, maxW, maxH);
  const W = parseFloat(cv.style.width), H = parseFloat(cv.style.height);
  stage.style.width = W + 'px';
  stage.style.height = H + 'px';
  card.style.width = W + 'px';
  card.style.height = H + 'px';
  await prepare(s);
  if (token !== rcpToken) return;
  const ctx = cv.getContext('2d')!;
  renderScene(ctx, s, { t: D.kind === 'scratch' ? Infinity : 0, scale, assets, noEffect: true });
  card.setAttribute('aria-label', rt('Your card'));
  const sealed = $('#rcp-sealed');
  const when = sharedPage ? '' : $<HTMLInputElement>('#opt-date').value;
  const target = when ? new Date(when + 'T00:00:00') : null;
  if (target && target.getTime() > Date.now()) {
    sealed.hidden = false;
    stage.hidden = true;
    $('#rcp-hint').hidden = true;
    const upd = () => {
      if (token !== rcpToken || view !== 'card') return;
      const ms = Math.max(0, target.getTime() - Date.now());
      const dd = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24, mm = Math.floor(ms / 6e4) % 60, ss = Math.floor(ms / 1e3) % 60;
      $('#rcp-count').textContent = `${dd}d ${hh}h ${mm}m ${ss}s`;
      $('#rcp-date').textContent = target.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
      if (view === 'card' && !sealed.hidden) setTimeout(upd, 1000);
    };
    upd();
  } else {
    sealed.hidden = true;
    stage.hidden = false;
    $('#rcp-hint').hidden = false;
  }
  rcpRun = mountReveal({
    root: stage, card, W, H, d: D, reduced, from,
    sfx: (n) => sfx(n),
    requestOpen: () => openCard(),
    onBurst: (x, y) => celebrate($<HTMLCanvasElement>('#burst'), x, y, burstColors(), QUIET.has(occ)),
  });
  stage.classList.remove('loading');
  hit.disabled = false;
  openingGuide(D, !stage.hidden);
  showCardSound(stage.hidden);
  syncSoundControl();
}

function showCardSound(locked = false) {
  const available = Boolean(rcpScene?.music) && !locked;
  $('#rcp-sound').hidden = !available;
  $('#rcp-soundtrack').hidden = !available || !rcpOpen;
}

async function openCard() {
  if (rcpOpen || !rcpRun || !rcpScene) return;
  rcpOpen = true;
  const s = rcpScene, run = rcpRun, token = rcpToken;
  const hit = $<HTMLButtonElement>('#rv-hit');
  const byKeyboard = hit.matches(':focus-visible') || $('#rcp-direct').matches(':focus-visible');
  hit.hidden = true;
  $('#rcp-how').hidden = true;
  $('#rv-gesture-marker').hidden = true;
  try { navigator.vibrate?.(12); } catch {}
  if (soundOn && !document.hidden) audio().resume().catch(() => {});
  if (s.music && soundOn) startMusic(s.music, 2.2, true);
  showCardSound();
  $('#rcp-hint').hidden = true;
  gsap.to('#rcp-head', { opacity: 0, height: 0, marginBottom: 0, duration: reduced ? 0 : 0.6, ease: 'power2.inOut', delay: reduced ? 0 : 0.35 });
  const cv = $<HTMLCanvasElement>('#rcp-cv');
  const ctx = cv.getContext('2d')!;
  const scale = cv.width / s.w;
  const t0 = performance.now() + Math.max(0, run.cardAt) * 1000;
  const duration = sceneSeconds(s.duration);
  const loop = (now: number) => {
    if (view !== 'card' || token !== rcpToken) return;
    const t = reduced ? Infinity : Math.min(duration, Math.max(0, (now - t0) / 1000));
    renderScene(ctx, s, { t, scale, assets, noEffect: reduced });
    rcpRaf = t < duration ? requestAnimationFrame(loop) : 0;
  };
  cancelAnimationFrame(rcpRaf);
  rcpRaf = requestAnimationFrame(loop);
  await run.open();
  if (token !== rcpToken) return;
  rcpRun = null;
  const after = $('#rcp-after');
  after.hidden = false;
  if (!reduced) gsap.from(after.children, { y: 14, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' });
  setRecipientArtLabel(s, incomingCard?.occasion ?? TEMPLATE_BY_ID.get(S.tpl)!.occasion);
  $('#rcp-live').textContent = rt('Your card is open.');
  if (byKeyboard) $('#rcp-card').focus({ preventScroll: true });
}

function syncSoundControl() {
  const pending = soundOn && musicOn && !musicNode;
  const b = $('#rcp-sound');
  const label = soundOn ? (pending ? 'Cancel sound loading' : (rcpOpen ? 'Stop card sound' : 'Mute card sound')) : 'Play card sound';
  b.innerHTML = ico(soundOn ? 'volume' : 'mute', 20);
  b.setAttribute('aria-label', rt(label));
  b.title = rt(label);
  $('#rcp-sound-toggle').textContent = rt(pending ? 'Cancel loading sound' : soundOn ? 'Stop sound' : 'Play sound');
  b.setAttribute('aria-pressed', String(!soundOn));
}
function setSound(on: boolean) {
  soundOn = on;
  if (!on) stopMusic();
  else if (rcpOpen && rcpScene?.music) void startMusic(rcpScene.music, 0.8, true);
  syncSoundControl();
}


const THANKS_EN = [
  'Thank you so much for the card{n}! It made my day.',
  'This made me smile. Thank you{n}!',
  'What a lovely surprise. Thank you for thinking of me{n}.',
  'Thank you{n}! Sending a big hug back.',
];
const THANKS_RU = [
  'Спасибо за открытку{n}! Она меня очень порадовала.',
  'Твоя открытка подняла мне настроение. Спасибо{n}!',
  'Вот это сюрприз! Спасибо за внимание{n}.',
  'Спасибо{n}! Обнимаю в ответ.',
];
const thanks = () => recipientLocale === 'ru' ? THANKS_RU : THANKS_EN;
function openThanks() {
  const from = senderName();
  const n = from ? `, ${from}` : '';
  const list = $('#thx-list');
  list.innerHTML = thanks().map((t, i) => `<button class="chip" data-thx="${i}">${esc(t.replace('{n}', n))}</button>`).join('');
  $<HTMLTextAreaElement>('#thx-text').value = thanks()[0].replace('{n}', n);
  $('#thx-share').hidden = !navigator.share;
  openDialog('#dlg-thanks');
}

/* Card tilt and light after it opens (mouse only; touch keeps scrolling). */
function bindTilt() {
  if (reduced) return;
  const stage = $('#rcp-stage');
  const card = $('#rcp-card');
  const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
  stage.addEventListener('pointermove', (e) => {
    if (!rcpOpen || rcpRun || e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    gsap.set(card, { transformPerspective: 1200 });
    rx(-py * 8);
    ry(px * 10);
    card.style.setProperty('--sx', `${(px + 0.5) * 100}%`);
    card.style.setProperty('--sy', `${(py + 0.5) * 100}%`);
    card.classList.add('lit');
  });
  stage.addEventListener('pointerleave', () => { rx(0); ry(0); card.classList.remove('lit'); });
}

/* Delivery thumbnails in the studio dock: each one is the real reveal in miniature, played on hover. */
const thumbRuns = new Map<HTMLElement, RevealRun>();
function paintRevealThumbs() {
  for (const r of thumbRuns.values()) r.destroy();
  thumbRuns.clear();
  const bg = paletteCss(S.palette);
  const occ = TEMPLATE_BY_ID.get(S.tpl)!.occasion;
  for (const th of $$<HTMLElement>('#pop [data-rvth]')) {
    const kind = th.dataset.rvth as RevealKind;
    const d: Delivery = kind === S.delivery.kind ? S.delivery
      : kind === 'scratch' ? { ...S.delivery, kind, color: FOILS[1][0] }
      : { ...(defaultDelivery(occ).kind === kind ? defaultDelivery(occ) : S.delivery.kind === 'scratch' ? defaultDelivery(occ) : S.delivery), kind };
    const mount = () => {
      thumbRuns.get(th)?.destroy();
      th.innerHTML = '';
      const box = document.createElement('div');
      box.className = 'rv-box';
      th.appendChild(box);
      const card = document.createElement('div');
      card.className = 'rv-mini';
      card.style.cssText = `position:absolute;left:0;top:0;width:30px;height:42px;border-radius:3px;background:${bg}`;
      box.appendChild(card);
      const run = mountReveal({ root: box, card, W: 30, H: 42, d, reduced, thumb: true });
      thumbRuns.set(th, run);
      return run;
    };
    const edition = editionOpening(kind);
    const still = () => {
      if (!edition) { mount(); return; }
      thumbRuns.get(th)?.destroy();
      thumbRuns.delete(th);
      th.innerHTML = edition.preview();
    };
    still();
    const btn = th.closest('button')!;
    let busy = false;
    btn.addEventListener('pointerenter', async () => {
      if (busy || reduced) return;
      busy = true;
      await (thumbRuns.get(th) ?? mount()).open();
      setTimeout(() => { if (th.isConnected) still(); busy = false; }, 750);
    });
  }
}

/* ------------------------------------------------------------ app shell */

// Views are switched in-page. The hash is only a bookmark: header buttons do not rely on
// link navigation, so pressing "Studio" while already in the studio still works.
let view = 'home';
type PreviewOrigin = 'delivery' | 'send' | 'studio';
type PreviewVisit = {
  key: number; pushed: boolean; origin: PreviewOrigin; tool: string | null;
  hud: string | null; hudTab: string; pausedAt: number | null; sendTop: number; stripLeft: number;
};
let previewVisit: PreviewVisit | null = null;
let previewSequence = 0;
let previewReturning = false;

function show(v: string, scrollTo?: string, options: { keepRoute?: boolean; restoreDraft?: boolean } = {}) {
  if (v !== 'editor' && inlineId) endInline();
  if (v !== 'editor' && replacement) setTool(null);
  if (sharedPage && v !== 'card') {
    releasePageAudio();
    location.assign(v === 'editor' ? '/#editor' : '/' + (scrollTo ? '#' + encodeURIComponent(scrollTo) : ''));
    return;
  }
  if (view === 'card' && v !== 'card') { releasePageAudio(); }
  view = v === 'editor' || v === 'card' ? v : 'home';
  if (view === 'home' || (view === 'editor' && !options.restoreDraft)) previewVisit = null;
  $$('[data-view]').forEach((el) => (el.hidden = el.dataset.view !== view));
  $$('[data-go]').forEach((a) => a.setAttribute('aria-current', String(a.dataset.go === view && !a.dataset.to)));
  document.body.dataset.page = view;
  const localPreview = view === 'card' && !sharedPage;
  $('#cta').hidden = view === 'editor' || localPreview;
  $('#preview-back').hidden = !localPreview;
  $('#cta').textContent = view === 'card' ? 'Make your own free card' : 'Start a free card';
  if (!sharedPage && !options.keepRoute) try {
    history.replaceState(null, '', `#${view === 'home' && scrollTo ? scrollTo : view}`);
  } catch {}
  if (view !== 'card') { clearOpeningGesture?.(); clearOpeningGesture = undefined; cancelAnimationFrame(rcpRaf); rcpToken++; rcpRun?.destroy(); rcpRun = null; }
  if (view !== 'card' && musicOn && view !== 'editor') stopMusic();
  if (view === 'editor') {
    if (!options.restoreDraft) restartAnim();
    requestAnimationFrame(() => refresh());
  } else { closeRadial(); closeHud(); }
  if (view === 'card' && (!sharedPage || incomingCard)) showRecipient();
  if (scrollTo) requestAnimationFrame(() => document.getElementById(scrollTo)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
  else window.scrollTo(0, 0);
}
const go = (v: string) => show(v);

function capturePreviewVisit(origin: PreviewOrigin, key = ++previewSequence): PreviewVisit {
  return {
    key, pushed: false, origin, tool, hud: hudKind, hudTab,
    pausedAt: playing ? editorTime() : scrubT,
    sendTop: $('#dlg-send').scrollTop, stripLeft: $('.dk-strip', $('#pop'))?.scrollLeft ?? 0,
  };
}
function enterStudioPreview(origin: PreviewOrigin) {
  if (sharedPage || view !== 'editor') return;
  if (inlineId) endInline();
  const visit = capturePreviewVisit(origin);
  try {
    history.pushState({ ywStudioPreview: visit.key }, '', '#card');
    visit.pushed = true;
  } catch { /* The dedicated return action still works if history is denied. */ }
  previewVisit = visit;
  closeDialogs();
  stopMusic();
  playing = false;
  scrubT = visit.pausedAt;
  if (editorFrame) { cancelAnimationFrame(editorFrame); editorFrame = 0; }
  show('card', undefined, { keepRoute: visit.pushed });
  $('#preview-back').focus({ preventScroll: true });
}
function restoreStudioPreview(keepRoute = false) {
  const visit = previewVisit;
  previewReturning = false;
  closeDialogs();
  if (!visit) { show('editor'); return; }
  tool = visit.tool;
  playing = false;
  scrubT = visit.pausedAt;
  show('editor', undefined, { keepRoute, restoreDraft: true });
  syncPlaybackButton();
  renderPop(true);
  const strip = $('.dk-strip', $('#pop'));
  if (strip) strip.scrollLeft = visit.stripLeft;
  if (visit.hud && cur()) { hudKind = visit.hud; hudTab = visit.hudTab; openHud(visit.hud); }
  if (visit.origin === 'send') {
    // Reopen the very same modal, not openSend(): that action would reset
    // options/status and run link stripping again.
    openDialog('#dlg-send');
    $('#dlg-send').scrollTop = visit.sendTop;
    $('[data-act=preview]')?.focus({ preventScroll: true });
  } else if (visit.origin === 'delivery') {
    $('[data-rvprev]')?.focus({ preventScroll: true });
  } else $('[data-go=editor]', $('header.top'))?.focus({ preventScroll: true });
}
function returnFromStudioPreview() {
  if (sharedPage || view !== 'card' || previewReturning) return;
  if (previewVisit?.pushed && history.state?.ywStudioPreview === previewVisit.key) {
    previewReturning = true;
    history.back();
    window.setTimeout(() => {
      if (view === 'card' && previewReturning) restoreStudioPreview();
    }, 800);
  } else restoreStudioPreview();
}



function openDialog(sel: string) {
  const d = $<HTMLDialogElement>(sel);
  if (!d.open) d.showModal();
}
function closeDialogs() {
  $$<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
}
let toastT = 0;
function toast(msg: string) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = window.setTimeout(() => (t.hidden = true), 3800);
}

function bind() {
  window.addEventListener('popstate', (event) => {
    if (sharedPage) return;
    const hash = location.hash.slice(1);
    if (view === 'card' && hash === 'editor' && previewVisit) {
      restoreStudioPreview(true);
    } else if (view === 'editor' && hash === 'card' && previewVisit && event.state?.ywStudioPreview === previewVisit.key) {
      previewVisit = { ...capturePreviewVisit(previewVisit.origin, previewVisit.key), pushed: true };
      closeDialogs();
      stopMusic();
      playing = false;
      show('card', undefined, { keepRoute: true });
      $('#preview-back').focus({ preventScroll: true });
    } else {
      previewReturning = false;
      const next = hash === 'card' || hash === 'editor' ? hash : 'home';
      if (next !== view) {
        if (next === 'card') previewVisit = null;
        closeDialogs();
        show(next, /^(scroll-dive|templates|write)$/.test(hash) ? hash : undefined, { keepRoute: true });
      }
    }
  });
  document.addEventListener('click', async (ev) => {
    const b = (ev.target as HTMLElement).closest('[data-act],[data-use],[data-occ],[data-shelf-style],[data-copy],[data-usemsg],[data-close],[data-go]') as HTMLElement | null;
    if (!b || b.closest('#pop,#hud,#strip,#radial')) return;
    const d = b.dataset;
    if (d.go) {
      ev.preventDefault();
      if (!sharedPage && d.go === 'card' && view === 'editor') enterStudioPreview('studio');
      else if (!sharedPage && d.go === 'editor' && view === 'card') returnFromStudioPreview();
      else show(d.go, d.to);
      return;
    }
    if (d.close != null) { closeDialogs(); return; }
    if (d.use) { setTemplate(d.use, false, d.matchFor); go('editor'); return; }
    if (d.copy) {
      const m = OCC[homeOcc].messages[+d.copy];
      try { await navigator.clipboard.writeText(m.t); b.textContent = 'Copied'; } catch { toast('Select the text to copy it.'); }
      return;
    }
    if (d.usemsg) {
      const first = templatesFor(homeOcc)[0];
      setTemplate(first.id, false);
      S.ov.subline = { text: OCC[homeOcc].messages[+d.usemsg].t };
      go('editor');
      return;
    }
    switch (d.act) {
      case 'make': if (view === 'card' && !sharedPage) returnFromStudioPreview(); else go('editor'); break;
      case 'undo':
      case 'redo': {
        const back = d.act === 'undo' ? undoStack : redoStack, forward = d.act === 'undo' ? redoStack : undoStack;
        if (back.length) {
          if (replacement) setTool(null);
          forward.push(JSON.stringify(S));
          const previous = S;
          S = JSON.parse(back.pop()!);
          if (S.music !== previous.music) stopMusic();
          if (previous.duration !== S.duration || changedStudioMotion(previous, S)) previewMotionEdit();
          refresh();
        }
        break;
      }
      case 'play':
        if (playing) { scrubT = editorTime(); playing = false; stopMusic(); }
        else { const from = scrubT != null && scrubT < DUR() - 0.05 ? scrubT : 0; editorStart = performance.now() - from * 1000; playing = true; scrubT = null; playStudioSoundAt(from); scheduleEditor(); }
        drawEditor(); renderChrome(); break;
      case 'replay': restartAnim(true); playStudioSoundAt(0); renderChrome(); break;
      case 'studio-sound': toggleStudioSound(); break;
      case 'layer-back':
      case 'layer-front': {
        const active = cur();
        if (active) layer(active, d.act === 'layer-back' ? 'down' : 'up');
        break;
      }
      case 'replace-object': chooseAction('replace'); break;
      case 'delete-object': chooseAction('del'); break;
      case 'clear-object': closeRadial(); closeHud(); select(null); drawEditor(); break;
      case 'reset': stopMusic(); commit(); S = fresh(S.tpl); select(null); restartAnim(); refresh(); break;
      case 'download': openDownloads(); break;
      case 'send': openSend(); break;
      case 'create-card-link': await createCardLink(); break;
      case 'create-group-link': await createCardLink(true); break;
      case 'copy-group-invite': await copyField('#group-invite-link'); break;
      case 'copy-group-manage': await copyField('#group-manage-link'); break;
      case 'copy-card-link': await copyField('#card-share-link'); break;
      case 'copy-manage-link': await copyField('#card-manage-link'); break;
      case 'native-card-share': if (issued) await nativeCardShare(issued.url); break;
      case 'card-qr-pdf':
        if (issued) {
          const version = issued;
          closeDialogs();
          try { await exportPDF({ scene: version.scene, signatures: [], name: `yippeewish-${S.tpl}`, link: version.url }); }
          catch { toast('Could not create the PDF. Please try again.'); }
        }
        break;
      case 'card-retry': await loadIncoming(); break;
      case 'card-delete': await deleteIncoming(b as HTMLButtonElement); break;
      case 'exp': {
        const format = $<HTMLSelectElement>('#vid-fmt').value;
        runExport(d.kind!, Object.hasOwn(FORMATS, format) ? format as FormatId : S.format);
        break;
      }
      case 'preview': enterStudioPreview('send'); break;
      case 'preview-back': returnFromStudioPreview(); break;
      case 'ics': {
        const date = $<HTMLInputElement>('#rem-date').value;
        if (!date) { toast('Pick a date first.'); break; }
        const occ = occName(TEMPLATE_BY_ID.get(S.tpl)!.occasion);
        await deliver('card-reminder.ics', new Blob([icsFor(date, occ)], { type: 'text/calendar' }), 'file');
        break;
      }
      case 'qr': {
        if (!issued) break;
        const a = document.createElement('a');
        a.href = issued.qr;
        a.download = 'yippeewish-qr.png';
        a.click();
        break;
      }
      case 'rcp-sound': setSound(!soundOn); break;
      case 'rcp-open': openCard(); break;
      case 'rcp-replay': showRecipient(); break;
      case 'rcp-download':
        if (rcpScene) openDownloads({ scene: rcpScene, signatures: [...incomingSignatures], name: 'yippeewish-card',
          link: sharedPage && CARD_ID.test(incomingId) ? cardUrl(incomingId, location.origin) : undefined });
        break;
      case 'rcp-share': if (sharedPage && CARD_ID.test(incomingId) && !managementToken) await nativeCardShare(cardUrl(incomingId, location.origin)); break;
      case 'rcp-thanks': openThanks(); break;
      case 'thx-copy': try { await navigator.clipboard.writeText($<HTMLTextAreaElement>('#thx-text').value); b.textContent = rt('Copied'); } catch { toast(rt('Select the text to copy it.')); } break;
      case 'thx-share': try { await navigator.share({ text: $<HTMLTextAreaElement>('#thx-text').value }); } catch {} break;
      case 'change-dlv': closeDialogs(); setTool('delivery'); break;
      case 'report': openDialog('#dlg-report'); break;
      case 'terms': openDialog('#dlg-terms'); break;
      case 'report-send': {
        if (!sharedPage || !incomingCard) break;
        const btn = b as HTMLButtonElement;
        btn.disabled = true;
        try {
          const response = await fetch('/api/cards/' + incomingId + '/report', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason: $<HTMLSelectElement>('#report-reason').value }) });
          if (!response.ok) throw new Error();
          closeDialogs(); toast(rt('Report sent. Thank you.'));
        } catch { toast(rt('Report not sent. Please try again.')); }
        finally { btn.disabled = false; }
        break;
      }
      case 'open-anyway':
        $('#rcp-sealed').hidden = true;
        $('#rcp-stage').hidden = false;
        $('#rcp-hint').hidden = false;
        openingGuide(incomingCard?.delivery ?? S.delivery, true);
        showCardSound();
        break;
    }
  });
  addEventListener('resize', () => { if (view === 'editor') drawEditor(); });
  addEventListener('keydown', (e) => {
    if (view === 'card' && !sharedPage && e.key === 'Escape' && !$('dialog[open]')) {
      e.preventDefault(); returnFromStudioPreview(); return;
    }
    if (view !== 'editor' || inlineId) return;
    if (e.key === 'Escape') { if (rad) closeRadial(true); else if (hudKind) closeHud(); else if (tool) setTool(null); else select(null); return; }
    if ((e.target as HTMLElement).matches('input,textarea,select,button,a,[contenteditable]')) return;
    const el = cur();
    if ((e.key === 'Delete' || e.key === 'Backspace') && el) { removeEl(el); e.preventDefault(); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { (document.querySelector(e.shiftKey ? '#redo' : '#undo') as HTMLElement).click(); e.preventDefault(); }
    if (el && e.key.startsWith('Arrow')) {
      const st = e.shiftKey ? 40 : 8;
      setPlacement(S, el.id,
        (el.x + (e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0)) / scene.w,
        (el.y + (e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0)) / scene.h);
      quick();
      e.preventDefault();
    }
    if (el && (e.key === 'Enter' || e.key === ' ') && !e.repeat) { const r = $('[data-h=menu]').getBoundingClientRect(); openRadial(r.left + r.width / 2, r.top + r.height / 2, true); e.preventDefault(); }
  });
}

$$('[data-ico]').forEach((n) => (n.innerHTML = ico(n.dataset.ico!, +(n.dataset.s || 20)) + n.innerHTML));
$('#thx-list').addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest('[data-thx]') as HTMLElement | null;
  if (!b) return;
  $<HTMLTextAreaElement>('#thx-text').value = b.textContent ?? '';
});
$('#opt-from').addEventListener('input', (ev) => {
  const v = (ev.target as HTMLInputElement).value.replace(/(https?:\/\/|www\.)\S*/gi, '').replace(/\S+@\S+/g, '').replace(/[<>]/g, '');
  S.from = v.slice(0, 40);
  refreshShareResult();
  shareStatus('');
  shareStatus('', true);
  save();
});
$('#rail').innerHTML = TOOLS.map(([id, label, icon]) => `<button data-tool="${id}" aria-pressed="false" aria-label="${label}">${ico(icon, 22)}<span>${label}</span></button>`).join('');
bind();
bindTilt();
if (sharedPage) {
  document.body.dataset.sharedCard = '';
  show('card');
  $('#rcp-language').hidden = false;
  applySharedRecipientLocale();
  $('#rcp-language-select').addEventListener('change', (ev) => {
    recipientLocale = (ev.target as HTMLSelectElement).value === 'ru' ? 'ru' : 'en';
    try { localStorage.setItem(RECIPIENT_LOCALE_KEY, recipientLocale); } catch {}
    applySharedRecipientLocale();
  });
  void loadIncoming();
} else {
  restore();
  bindStudio();
  bindHomeMatch();
  renderHome();
  startHeroOrbit();
  // Deep link from the card pages: /?t=<templateId>#editor opens that design.
  {
    const params = new URLSearchParams(location.search);
    const t = params.get('t');
    if (t && TEMPLATE_BY_ID.has(t)) {
      setTemplate(t, false, params.get('for') ?? undefined);
      history.replaceState(null, '', location.pathname + location.hash);
    }
  }
  const pageHash = location.hash.slice(1);
  show(/^(editor|card)$/.test(pageHash) ? pageHash : 'home', /^(scroll-dive|templates|write)$/.test(pageHash) ? pageHash : undefined);
}
void LAYOUTS;

/* ------------------------------------------------- analytics consent */
// The preview has no analytics IDs, so the banner is shown for review only (add ?consent to the address).
function consentBanner() {
  const demo = /[?&]consent\b/.test(location.search);
  const b = $('#consent');
  const open = () => { b.hidden = false; requestAnimationFrame(() => b.classList.add('on')); };
  b.addEventListener('click', (ev) => {
    const t = (ev.target as HTMLElement).closest('[data-consent]') as HTMLElement | null;
    if (!t) return;
    setConsent(t.dataset.consent === 'yes' ? 'granted' : 'denied');
    b.classList.remove('on');
    setTimeout(() => (b.hidden = true), 300);
    toast(t.dataset.consent === 'yes' ? 'Thanks! Card text stays hidden from analytics.' : 'Okay, no analytics.');
  });
  $('#privacy-settings').addEventListener('click', open);
  if (!demo && (!analyticsEnabled() || getConsent() !== null)) { loadAnalytics(); return; }
  setTimeout(open, 1200);
}
if (!sharedPage) { consentBanner(); installHorizontalScroll(); }

