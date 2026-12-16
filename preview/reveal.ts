/**
 * Card delivery ("reveal") styles: how a card arrives for the recipient.
 *
 * Every reveal draws its own packaging around one card element and animates
 * it with GSAP. The card element always ends at its natural place (x 0, y 0,
 * scale 1) inside the stage, and all packaging is removed when the reveal is
 * done, so nothing can stay stuck on top of the card.
 *
 * The same code draws the small live thumbnails in the studio's Delivery dock
 * (thumb mode: no sound, no confetti).
 */
import { gsap } from 'gsap';

export type RevealKind = 'envelope' | 'giftbox' | 'curtain' | 'polaroid' | 'scratch';

export interface Delivery {
  kind: RevealKind;
  /** Main material: envelope paper, box, curtain or foil. */
  color: string;
  /** Seal wax or ribbon. */
  accent: string;
  /** Envelope liner pattern. */
  liner: LinerId;
  /** One or two characters pressed into the wax seal. */
  seal: string;
}

export type LinerId = 'dots' | 'stripes' | 'confetti' | 'hearts' | 'stars' | 'plain';

export const REVEALS: { id: RevealKind; label: string; hint: string }[] = [
  { id: 'envelope', label: 'Envelope', hint: 'Breaks the wax seal, the card slides out' },
  { id: 'giftbox', label: 'Gift box', hint: 'Unties the ribbon and lifts the lid' },
  { id: 'curtain', label: 'Curtain', hint: 'Velvet curtains open on your card' },
  { id: 'polaroid', label: 'Photo', hint: 'An instant photo that develops' },
  { id: 'scratch', label: 'Scratch-off', hint: 'They scratch the foil to see it' },
];

/** Paper and material colors. Names are for screen readers. */
export const MATERIALS: [string, string][] = [
  ['#e8615a', 'coral'], ['#f2c4bd', 'blush'], ['#f3e9d8', 'cream'], ['#c9a27a', 'kraft'], ['#9db5a0', 'sage'],
  ['#9ec3e6', 'sky'], ['#1f2440', 'midnight'], ['#1f5c4a', 'emerald'], ['#8e2c48', 'berry'], ['#2b2b33', 'charcoal'],
];
export const ACCENTS: [string, string][] = [
  ['#a8322b', 'red wax'], ['#c59a3e', 'gold'], ['#22305c', 'navy'], ['#2e6b4f', 'green'], ['#6b2e5f', 'plum'], ['#f4efe6', 'pearl'], ['#2a2a2e', 'black'],
];
export const FOILS: [string, string][] = [['#c8ccd6', 'silver'], ['#d8b25a', 'gold'], ['#e4a7a0', 'rose gold'], ['#a9b8f0', 'holographic']];
export const LINERS: [LinerId, string][] = [['dots', 'Dots'], ['stripes', 'Stripes'], ['confetti', 'Confetti'], ['hearts', 'Hearts'], ['stars', 'Stars'], ['plain', 'Plain']];

/** Occasions that should open quietly: no confetti cannon, a soft glow instead. */
export const QUIET = new Set(['sympathy', 'get-well', 'thinking-of-you', 'apology', 'cheer-up', 'good-night', 'jumma-mubarak', 'blessed-sunday', 'baptism', 'first-communion', 'vesak']);

export function defaultDelivery(occasion: string): Delivery {
  const d = (kind: RevealKind, color: string, accent: string, liner: LinerId = 'dots'): Delivery => ({ kind, color, accent, liner, seal: 'Y' });
  switch (occasion) {
    case 'birthday': return d('giftbox', '#e8615a', '#f4efe6');
    case 'christmas': return d('giftbox', '#8e2c48', '#c59a3e');
    case 'hanukkah': return d('giftbox', '#22305c', '#f4efe6');
    case 'thank-you': case 'housewarming': case 'retirement': case 'congratulations': case 'teachers-day': case 'new-job':
      return d('giftbox', '#1f5c4a', '#c59a3e');
    case 'mothers-day': return d('giftbox', '#f2c4bd', '#8e2c48');
    case 'fathers-day': return d('giftbox', '#1f2440', '#c59a3e');
    case 'new-baby': case 'baby-shower': return d('polaroid', '#f4efe6', '#9ec3e6');
    case 'new-year': case 'graduation': case 'halloween': return d('curtain', occasion === 'halloween' ? '#2b2b33' : '#1f2440', '#c59a3e');
    case 'lunar-new-year': case 'songkran': case 'holi': return d('curtain', '#a8322b', '#c59a3e');
    case 'anniversary': case 'love': case 'valentines-day': return d('envelope', '#8e2c48', '#c59a3e', 'hearts');
    case 'wedding': case 'engagement': return d('envelope', '#f3e9d8', '#c59a3e', 'stripes');
    case 'sympathy': case 'get-well': case 'thinking-of-you': case 'apology': return d('envelope', '#f3e9d8', '#22305c', 'plain');
    case 'eid-al-fitr': case 'eid-al-adha': case 'ramadan': case 'diwali': case 'mid-autumn-festival': case 'chuseok':
      return d('envelope', '#1f2440', '#c59a3e', 'stars');
    case 'belated-birthday': case 'pet-birthday': case 'quinceanera': case 'promotion': case 'childrens-day': case 'galentines-day':
      return d('giftbox', occasion === 'galentines-day' || occasion === 'quinceanera' ? '#f2c4bd' : '#e8615a', occasion === 'promotion' ? '#c59a3e' : '#f4efe6');
    case 'bar-mitzvah': case 'bat-mitzvah': case 'name-day': case 'nurses-day': case 'doctors-day': case 'kwanzaa':
      return d('giftbox', '#22305c', '#c59a3e');
    case 'happy-weekend': case 'happy-friday': case 'mardi-gras': case 'april-fools': case 'st-patricks-day': case 'australia-day':
      return d('curtain', occasion === 'st-patricks-day' ? '#1f5c4a' : '#a8322b', '#c59a3e');
    case 'navratri': case 'dussehra': case 'ganesh-chaturthi': case 'makar-sankranti': case 'republic-day-india':
      return d('curtain', '#c2571b', '#c59a3e');
    case 'lantern-festival': return d('curtain', '#a8322b', '#c59a3e');
    case 'good-morning': case 'good-afternoon': case 'have-a-nice-day': case 'happy-monday': case 'earth-day':
      return d('polaroid', '#f4efe6', '#f2b632');
    case 'good-night': case 'good-evening': case 'jumma-mubarak': case 'vesak': return d('envelope', '#1f2440', '#c59a3e', 'stars');
    case 'miss-you': case 'sending-hugs': case 'cheer-up': return d('envelope', '#f2c4bd', '#8e2c48', 'hearts');
    case 'blessed-sunday': case 'baptism': case 'first-communion': case 'orthodox-christmas': return d('envelope', '#f3e9d8', '#c59a3e', 'stars');
    default: return d('envelope', '#e8615a', '#a8322b', 'dots');
  }
}

export function normDelivery(x: Partial<Delivery> | undefined, occasion: string): Delivery {
  const base = defaultDelivery(occasion);
  if (!x || !REVEALS.some((r) => r.id === x.kind)) return base;
  return { ...base, ...x, seal: (x.seal ?? base.seal).slice(0, 2) };
}

export interface RevealCtx {
  /** Positioned container. The card's natural box is centered in it. */
  root: HTMLElement;
  /** The card element (canvas wrapper), sized W x H. */
  card: HTMLElement;
  W: number;
  H: number;
  d: Delivery;
  reduced: boolean;
  thumb?: boolean;
  from?: string;
  sfx?: (name: Sfx) => void;
  /** Lets a reveal finish by itself (scratch-off). */
  requestOpen?: () => void;
  /** Called at the moment the card is free, with its center in viewport pixels. */
  onBurst?: (x: number, y: number) => void;
}
export type Sfx = 'crack' | 'paper' | 'whoosh' | 'chime' | 'pop' | 'scratch' | 'ribbon';
export interface RevealRun {
  /** Seconds after open() at which the card first shows; the card's own animation starts then. */
  cardAt: number;
  open(): Promise<void>;
  destroy(): void;
}

/* ------------------------------------------------------------ helpers */

const NS = 'http://www.w3.org/2000/svg';
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement, style: Partial<CSSStyleDeclaration> = {}) {
  const e = document.createElement(tag);
  e.className = cls;
  Object.assign(e.style, style);
  parent?.appendChild(e);
  return e;
}
function svg(w: number, h: number, inner: string, cls = '') {
  return `<svg class="${cls}" xmlns="${NS}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">${inner}</svg>`;
}
function hexRgb(h: string): [number, number, number] {
  const m = h.replace('#', '');
  const n = parseInt(m.length === 3 ? m.split('').map((c) => c + c).join('') : m, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Mix toward white (amt > 0) or black (amt < 0). */
export function shade(h: string, amt: number) {
  const [r, g, b] = hexRgb(h);
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  const f = (c: number) => Math.round(c + (t - c) * p).toString(16).padStart(2, '0');
  return '#' + f(r) + f(g) + f(b);
}
export function lum(h: string) {
  const [r, g, b] = hexRgb(h).map((c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const uid = (() => { let n = 0; return (p: string) => `${p}${++n}`; })();

let noiseUrl = '';
/** A small paper grain tile, made once. */
function noise() {
  if (noiseUrl) return noiseUrl;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const im = x.createImageData(128, 128);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = 110 + Math.random() * 120;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = 26;
  }
  x.putImageData(im, 0, 0);
  noiseUrl = c.toDataURL();
  return noiseUrl;
}

export function linerCss(id: LinerId, paper: string, accent: string) {
  const base = shade(paper, lum(paper) > 0.5 ? -0.06 : 0.12);
  const a = accent;
  const enc = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  switch (id) {
    case 'dots': return `radial-gradient(${a} 22%, transparent 24%) 0 0/14px 14px, radial-gradient(${a} 22%, transparent 24%) 7px 7px/14px 14px, ${base}`;
    case 'stripes': return `repeating-linear-gradient(90deg, ${a} 0 6px, ${base} 6px 14px)`;
    case 'confetti': return `${enc(`<svg xmlns="${NS}" width="40" height="40"><g opacity=".9"><rect x="4" y="6" width="7" height="3" rx="1" fill="#e8615a" transform="rotate(30 7 7)"/><rect x="24" y="4" width="7" height="3" rx="1" fill="#f6d35b" transform="rotate(-20 27 5)"/><rect x="14" y="22" width="7" height="3" rx="1" fill="#2f7fbf" transform="rotate(60 17 23)"/><circle cx="32" cy="28" r="2" fill="#3f8f6b"/><circle cx="8" cy="32" r="2" fill="${a}"/></g></svg>`)} 0 0/40px 40px, ${base}`;
    case 'hearts': return `${enc(`<svg xmlns="${NS}" width="28" height="28"><path d="M14 20s-6-3.7-6-7.6A3.2 3.2 0 0 1 14 11a3.2 3.2 0 0 1 6 1.4C20 16.3 14 20 14 20z" fill="${a}" opacity=".85"/></svg>`)} 0 0/28px 28px, ${base}`;
    case 'stars': return `${enc(`<svg xmlns="${NS}" width="36" height="36"><path d="M10 6l1.2 3 3 1.2-3 1.2L10 14.4 8.8 11.4l-3-1.2 3-1.2zM27 21l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="${a}"/></svg>`)} 0 0/36px 36px, ${base}`;
    default: return base;
  }
}

/** A wax seal: wobbly rim, raised ring and a pressed letter. */
function sealSvg(color: string, letter: string, idSeed: string) {
  const pts: string[] = [];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = 46 + Math.sin(i * 2.7) * 2.6 + Math.cos(i * 1.3) * 1.8;
    pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`);
  }
  const g = `sg${idSeed}`;
  const light = lum(color) > 0.45;
  const ink = light ? shade(color, -0.45) : shade(color, -0.35);
  const hi = shade(color, 0.35);
  const fs = [...letter].length > 1 ? 30 : 42;
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><defs>
<radialGradient id="${g}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, -0.3)}"/></radialGradient></defs>
<polygon points="${pts.join(' ')}" fill="url(#${g})"/>
<circle cx="50" cy="50" r="31" fill="none" stroke="${shade(color, -0.22)}" stroke-width="3.5"/>
<circle cx="50" cy="50" r="31" fill="none" stroke="${hi}" stroke-opacity=".45" stroke-width="1.2" transform="translate(-.8 -.8)"/>
<text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-family="Fraunces, Georgia, serif" font-style="italic" font-weight="600" font-size="${fs}" fill="${hi}" fill-opacity=".55" transform="translate(-.9 -.9)">${esc(letter)}</text>
<text x="50" y="51" text-anchor="middle" dominant-baseline="central" font-family="Fraunces, Georgia, serif" font-style="italic" font-weight="600" font-size="${fs}" fill="${ink}">${esc(letter)}</text>
<ellipse cx="36" cy="30" rx="12" ry="6" fill="#fff" opacity=".18" transform="rotate(-30 36 30)"/></svg>`;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

let cssDone = false;
function ensureCss() {
  if (cssDone) return;
  cssDone = true;
  const st = document.createElement('style');
  st.textContent = `
.rv{position:absolute;inset:0;pointer-events:none}
.rv *{box-sizing:border-box}
.rv .pk{position:absolute;left:0;top:0;width:100%;height:100%}
.rv .paper{position:absolute;background-image:var(--grain);background-blend-mode:multiply}
.rv .shadow{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.42),transparent);filter:blur(2px)}
.rv .clip{position:absolute;left:0;top:0;overflow:hidden}
.rv .seal{position:absolute;filter:drop-shadow(0 3px 4px rgba(0,0,0,.3))}
.rv .seal .half{position:absolute;inset:0}
.rv .ring{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.55);opacity:0}
.rv .from{position:absolute;left:0;right:0;text-align:center;font-family:Caveat,'Comic Sans MS',cursive;font-weight:700;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rv .sheen{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.rv .sheen::after{content:"";position:absolute;top:-20%;bottom:-20%;width:30%;left:-40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.28),transparent);transform:skewX(-16deg);animation:rvsheen 5.5s ease-in-out infinite 1.2s}
@keyframes rvsheen{0%,62%{left:-40%}100%{left:130%}}
.rv .foil{position:absolute;touch-action:none;pointer-events:auto;cursor:grab}
.rv .curt{position:absolute;top:0;height:100%;transform-origin:50% 0}
.rv .val{position:absolute;left:-4%;right:-4%;top:0}
.rv .pol{position:absolute;background:#fbfaf7;border-radius:3px;box-shadow:0 18px 40px -16px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.18)}
.rv .pol .cap{position:absolute;left:0;right:0;text-align:center;font-family:Caveat,'Comic Sans MS',cursive;font-weight:700;color:#3a3530;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6%}
.rv .dev{position:absolute;background:#241c17}
.rv .bow{position:absolute;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))}
`;
  document.head.appendChild(st);
}

/** Places the card for a reveal: origin top center, at x/y offset and scale from its natural box. */
function placeCard(card: HTMLElement, y: number, s: number) {
  gsap.set(card, { transformOrigin: '50% 0%', x: 0, y, scale: s, rotationX: 0, rotation: 0, opacity: 1, filter: 'none', zIndex: 'auto' });
}

function finishCard(card: HTMLElement, root: HTMLElement) {
  gsap.set(card, { clearProps: 'transform,filter,opacity,zIndex,transformOrigin' });
  if (card.parentElement !== root) root.appendChild(card);
}

/* ------------------------------------------------------------ reveals */

export function mountReveal(ctx: RevealCtx): RevealRun {
  ensureCss();
  const fn = { envelope, giftbox, curtain, polaroid, scratch }[ctx.d.kind] ?? envelope;
  return fn(ctx);
}

function shell(ctx: RevealCtx) {
  const { root, W, H } = ctx;
  const rw = root.clientWidth || W, rh = root.clientHeight || H;
  const ox = (rw - W) / 2, oy = (rh - H) / 2;
  const layer = el('div', 'rv', root, { left: ox + 'px', top: oy + 'px', width: W + 'px', height: H + 'px', inset: 'auto' });
  layer.style.setProperty('--grain', `url(${noise()})`);
  // The card lives in the layer while the reveal runs, so both share one origin.
  ctx.card.style.position = 'absolute';
  ctx.card.style.left = '0';
  ctx.card.style.top = '0';
  layer.appendChild(ctx.card);
  const idle: gsap.core.Animation[] = [];
  const kill = () => { idle.forEach((a) => a.kill()); idle.length = 0; };
  const done = () => {
    kill();
    gsap.killTweensOf(layer.querySelectorAll('*'));
    ctx.card.style.left = ox + 'px';
    ctx.card.style.top = oy + 'px';
    finishCard(ctx.card, root);
    layer.remove();
  };
  return { layer, idle, kill, done, ox, oy };
}

/** Reduced motion: the packaging fades away and the card fades in. */
function quickOpen(ctx: RevealCtx, sh: ReturnType<typeof shell>, pk: HTMLElement) {
  return new Promise<void>((res) => {
    sh.kill();
    gsap.timeline({ onComplete: () => { sh.done(); res(); } })
      .to(pk, { opacity: 0, duration: 0.3 })
      .fromTo(ctx.card, { opacity: 0, scale: 1, y: 0 }, { opacity: 1, duration: 0.35 }, 0.1);
  });
}

function burstAt(ctx: RevealCtx, frac = 0.4) {
  if (ctx.thumb || ctx.reduced || !ctx.onBurst) return;
  const r = ctx.card.getBoundingClientRect();
  ctx.onBurst(r.left + r.width / 2, r.top + r.height * frac);
}

/* -------- envelope -------- */

function envelope(ctx: RevealCtx): RevealRun {
  const { W, H, d, reduced, thumb } = ctx;
  const sh = shell(ctx);
  const id = uid('e');
  const paper = d.color;
  const dark = shade(paper, -0.18), darker = shade(paper, -0.3), light = shade(paper, 0.18);
  const ew = W * (thumb ? 1.12 : 1.02), eh = ew * 0.68;
  const ex = (W - ew) / 2, ey = H * (thumb ? 0.56 : 0.44) - eh / 2;
  const pk = el('div', 'pk', sh.layer);
  const shadow = el('div', 'shadow', pk, { left: ex + ew * 0.06 + 'px', width: ew * 0.88 + 'px', top: ey + eh - eh * 0.06 + 'px', height: eh * 0.22 + 'px' });
  // Inside of the envelope with its liner.
  const back = el('div', 'paper', pk, { left: ex + 'px', top: ey + 'px', width: ew + 'px', height: eh + 'px', borderRadius: ew * 0.025 + 'px', background: `linear-gradient(180deg,${darker},${dark})`, boxShadow: '0 30px 60px -28px rgba(0,0,0,.55)' });
  el('div', '', back, { position: 'absolute', left: '5%', right: '5%', top: '4%', height: '58%', clipPath: 'polygon(0 0,100% 0,50% 100%)', background: linerCss(d.liner, paper, d.accent), opacity: '.95' });
  // Card sits inside, clipped at the envelope's bottom edge.
  const clip = el('div', 'clip', pk, { width: W + 'px', height: ey + eh * 0.965 + 'px' });
  const s0 = (ew * 0.86) / W;
  const cardTop = ey + eh * 0.08;
  clip.appendChild(ctx.card);
  placeCard(ctx.card, cardTop, s0);
  // Front pocket: two side folds and the bottom fold.
  const front = el('div', 'paper', pk, { left: ex + 'px', top: ey + 'px', width: ew + 'px', height: eh + 'px', borderRadius: ew * 0.025 + 'px', overflow: 'hidden' });
  front.innerHTML = svg(1000, 680, `<defs>
<linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${paper}"/></linearGradient>
<linearGradient id="${id}r" x1="1" x2="0"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${paper}"/></linearGradient>
<linearGradient id="${id}b" y1="0" y2="1"><stop offset="0" stop-color="${shade(paper, 0.08)}"/><stop offset="1" stop-color="${shade(paper, -0.06)}"/></linearGradient></defs>
<path d="M0 0 L0 680 L480 372 Q500 360 520 372 L1000 680 L1000 0 L540 330 Q500 356 460 330 Z" fill="${dark}" opacity="0"/>
<path d="M0 6 L0 680 L478 372 Q500 356 522 372 Z" fill="url(#${id}l)"/>
<path d="M1000 6 L1000 680 L522 372 Q500 356 478 372 Z" fill="url(#${id}r)"/>
<path d="M0 680 L462 338 Q500 312 538 338 L1000 680 Z" fill="url(#${id}b)"/>
<path d="M0 680 L462 338 Q500 312 538 338 L1000 680" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="3"/>
<path d="M0 6 L478 372 M1000 6 L522 372" fill="none" stroke="#000" stroke-opacity=".07" stroke-width="2.5"/>
<path d="M3 680 L464 341" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>`);
  el('div', 'sheen', front);
  if (ctx.from && !thumb) {
    const f = el('div', 'from', front, { bottom: eh * 0.09 + 'px', fontSize: Math.max(14, ew * 0.055) + 'px', color: lum(paper) > 0.45 ? shade(paper, -0.6) : shade(paper, 0.75) });
    f.textContent = 'from ' + ctx.from;
  }
  // Top flap with an outside face and a liner face.
  const fh = eh * 0.6;
  const flap = el('div', '', pk, { position: 'absolute', left: ex + 'px', top: ey + 'px', width: ew + 'px', height: fh + 'px', transformStyle: 'preserve-3d', zIndex: '4' });
  const fOut = el('div', 'paper', flap, { inset: '0', backfaceVisibility: 'hidden', filter: 'drop-shadow(0 4px 5px rgba(0,0,0,.18))' });
  fOut.innerHTML = svg(1000, 440, `<defs><linearGradient id="${id}f" y1="0" y2="1"><stop offset="0" stop-color="${shade(paper, 0.12)}"/><stop offset="1" stop-color="${shade(paper, 0.02)}"/></linearGradient></defs>
<path d="M0 0 L1000 0 L548 404 Q500 446 452 404 Z" fill="url(#${id}f)"/><path d="M0 2 L1000 2" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>`);
  const fIn = el('div', '', flap, { position: 'absolute', inset: '0', backfaceVisibility: 'hidden', transform: 'rotateX(180deg)', clipPath: 'polygon(0 0,100% 0,54.8% 92%,50% 100%,45.2% 92%)', background: linerCss(d.liner, paper, d.accent) });
  void fIn;
  // Wax seal at the tip of the flap.
  const ss = ew * (thumb ? 0.24 : 0.17);
  const seal = el('div', 'seal', pk, { left: ex + ew / 2 - ss / 2 + 'px', top: ey + fh * 0.93 - ss / 2 + 'px', width: ss + 'px', height: ss + 'px', zIndex: '5' });
  const letter = d.seal || 'Y';
  const left = el('div', 'half', seal, { clipPath: 'polygon(0 0,52% 0,46% 40%,56% 62%,48% 100%,0 100%)' });
  const right = el('div', 'half', seal, { clipPath: 'polygon(52% 0,100% 0,100% 100%,48% 100%,56% 62%,46% 40%)' });
  left.innerHTML = right.innerHTML = sealSvg(d.accent, letter, id);
  const ring = el('div', 'ring', pk, { left: ex + ew / 2 - ss * 0.7 + 'px', top: ey + fh * 0.93 - ss * 0.7 + 'px', width: ss * 1.4 + 'px', height: ss * 1.4 + 'px' });

  if (!reduced && !thumb) {
    sh.idle.push(gsap.to([back, clip, front, flap, seal, ring], { y: -5, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    sh.idle.push(gsap.to(shadow, { scaleX: 0.92, opacity: 0.75, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    sh.idle.push(gsap.fromTo(ring, { scale: 0.8, opacity: 0.7 }, { scale: 1.35, opacity: 0, duration: 1.8, ease: 'power1.out', repeat: -1, repeatDelay: 0.6 }));
  }

  return {
    cardAt: reduced ? 0 : 1.25,
    destroy: sh.done,
    open() {
      if (reduced) return quickOpen(ctx, sh, pk);
      sh.kill();
      gsap.set([back, clip, front, flap, seal, shadow], { y: 0 });
      gsap.set(ring, { opacity: 0 });
      const cardH = H * s0;
      const rise = Math.min(ey + eh * 0.95 - cardH, ey - eh * 0.22) - cardTop;
      return new Promise<void>((res) => {
        const tl = gsap.timeline({ onComplete: () => { sh.done(); res(); } });
        tl.call(() => ctx.sfx?.('crack'))
          .to(seal, { scale: 1.12, duration: 0.12, ease: 'power2.out' })
          .to(left, { x: -ss * 0.25, y: ss * 0.9, rotation: -38, opacity: 0, duration: 0.5, ease: 'power2.in' }, '>-0.02')
          .to(right, { x: ss * 0.25, y: ss * 0.95, rotation: 34, opacity: 0, duration: 0.5, ease: 'power2.in' }, '<')
          .call(() => ctx.sfx?.('paper'), [], 0.25)
          .to(flap, { rotationX: 180, transformPerspective: ew * 2.2, transformOrigin: '50% 0%', duration: 0.62, ease: 'power2.inOut' }, 0.25)
          .set(flap, { zIndex: 0 }, 0.56)
          .set(clip, { zIndex: 1 }, 0.56)
          .to(ctx.card, { y: cardTop + rise, duration: 0.7, ease: 'power3.out' }, 0.82)
          .call(() => {
            // Out of the pocket: the card moves in front of the envelope.
            const r = ctx.card;
            sh.layer.appendChild(r);
            gsap.set(r, { zIndex: 6 });
            ctx.sfx?.('whoosh');
          }, [], 1.42)
          .to([back, front, flap, shadow], { y: H * 0.9, rotation: 4, opacity: 0, duration: 0.75, ease: 'power2.in' }, 1.42)
          .to(ctx.card, { y: 0, scale: 1, duration: 1.05, ease: 'back.out(1.04)' }, 1.42)
          .fromTo(ctx.card, { rotationX: 0 }, { keyframes: [{ rotationX: 7, duration: 0.4 }, { rotationX: 0, duration: 0.65, ease: 'power2.out' }], transformPerspective: 2600 }, 1.42)
          .call(() => { ctx.sfx?.('chime'); burstAt(ctx); }, [], 1.95);
      });
    },
  };
}

/* -------- gift box -------- */

function giftbox(ctx: RevealCtx): RevealRun {
  const { W, H, d, reduced, thumb } = ctx;
  const sh = shell(ctx);
  const id = uid('g');
  const c = d.color, rib = d.accent;
  const bw = W * (thumb ? 1.0 : 0.9), bh = bw * 0.6;
  const bx = (W - bw) / 2, by = H * 0.6 - bh / 2 + H * 0.04;
  const lw = bw * 1.07, lh = bh * 0.27, lx = (W - lw) / 2, ly = by - lh * 0.72;
  const pk = el('div', 'pk', sh.layer);
  const shadow = el('div', 'shadow', pk, { left: bx + 'px', width: bw + 'px', top: by + bh - bh * 0.08 + 'px', height: bh * 0.24 + 'px' });
  // Inside rim, seen once the lid is off.
  const inner = el('div', 'paper', pk, { left: bx + bw * 0.02 + 'px', top: by - bh * 0.06 + 'px', width: bw * 0.96 + 'px', height: bh * 0.2 + 'px', background: shade(c, -0.42), clipPath: 'polygon(4% 0,96% 0,100% 100%,0 100%)' });
  const clip = el('div', 'clip', pk, { width: W + 'px', height: by + bh * 0.97 + 'px' });
  const s0 = (bw * 0.82) / W;
  const cardTop = by + bh * 0.02;
  clip.appendChild(ctx.card);
  placeCard(ctx.card, cardTop, s0);
  const box = el('div', 'paper', pk, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px', borderRadius: `0 0 ${bw * 0.03}px ${bw * 0.03}px`, overflow: 'hidden', background: `linear-gradient(180deg,${shade(c, 0.04)},${shade(c, -0.12)})`, boxShadow: `inset 0 -${bh * 0.06}px ${bh * 0.12}px -${bh * 0.06}px rgba(0,0,0,.25)` });
  const vb = el('div', '', box, { position: 'absolute', left: '43%', width: '14%', top: '0', bottom: '0', background: `linear-gradient(90deg,${shade(rib, -0.12)},${shade(rib, 0.18)} 45%,${rib} 60%,${shade(rib, -0.1)})`, transformOrigin: '50% 0' });
  el('div', 'sheen', box);
  const lid = el('div', 'paper', pk, { left: lx + 'px', top: ly + 'px', width: lw + 'px', height: lh + 'px', borderRadius: lw * 0.02 + 'px', overflow: 'hidden', background: `linear-gradient(180deg,${shade(c, 0.16)},${shade(c, -0.02)})`, boxShadow: `0 ${lh * 0.25}px ${lh * 0.35}px -${lh * 0.15}px rgba(0,0,0,.35)`, zIndex: '3' });
  const lb = el('div', '', lid, { position: 'absolute', left: '43.5%', width: '13%', top: '0', bottom: '0', background: `linear-gradient(90deg,${shade(rib, -0.12)},${shade(rib, 0.18)} 45%,${rib} 60%,${shade(rib, -0.1)})` });
  const bowW = bw * 0.46, bowH = bowW * 0.62;
  const bow = el('div', 'bow', pk, { left: W / 2 - bowW / 2 + 'px', top: ly - bowH * 0.72 + 'px', width: bowW + 'px', height: bowH + 'px', zIndex: '4' });
  const r1 = shade(rib, 0.2), r2 = shade(rib, -0.18);
  bow.innerHTML = svg(200, 124, `<defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${r1}"/><stop offset="1" stop-color="${r2}"/></linearGradient></defs>
<g class="lp"><path d="M100 84 C70 20 18 18 22 62 C25 92 70 92 100 84Z" fill="url(#${id}b)"/><path d="M100 84 C76 44 44 40 42 62" fill="none" stroke="${r2}" stroke-opacity=".5" stroke-width="3"/></g>
<g class="rp"><path d="M100 84 C130 20 182 18 178 62 C175 92 130 92 100 84Z" fill="url(#${id}b)"/><path d="M100 84 C124 44 156 40 158 62" fill="none" stroke="${r2}" stroke-opacity=".5" stroke-width="3"/></g>
<g class="tl"><path d="M94 88 L66 124 L80 122 L86 112 L98 92Z" fill="${r2}"/><path d="M106 88 L134 124 L120 122 L114 112 L102 92Z" fill="${r2}"/></g>
<ellipse class="kn" cx="100" cy="84" rx="15" ry="13" fill="${rib}" stroke="${r2}" stroke-width="2"/>`);
  const [lp, rp, tl] = ['.lp', '.rp', '.tl'].map((q) => bow.querySelector(q)!);

  if (!reduced && !thumb) {
    // A little shake now and then: something is inside.
    const shake = gsap.timeline({ repeat: -1, repeatDelay: 2.4, delay: 1.2 });
    shake.to([box, lid, bow, inner, clip], { rotation: -2.2, transformOrigin: '50% 100%', duration: 0.09 })
      .to([box, lid, bow, inner, clip], { rotation: 2.2, duration: 0.09, repeat: 3, yoyo: true })
      .to([box, lid, bow, inner, clip], { rotation: 0, duration: 0.2, ease: 'power2.out' });
    sh.idle.push(shake);
    sh.idle.push(gsap.to([lp, rp], { scale: 1.05, transformOrigin: '50% 68%', duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  }

  return {
    cardAt: reduced ? 0 : 1.1,
    destroy: sh.done,
    open() {
      if (reduced) return quickOpen(ctx, sh, pk);
      sh.kill();
      gsap.set([box, lid, bow, inner, clip], { rotation: 0 });
      const cardH = H * s0;
      const rise = Math.min(by + bh * 0.92 - cardH, by - bh * 0.75) - cardTop;
      return new Promise<void>((res) => {
        const t = gsap.timeline({ onComplete: () => { sh.done(); res(); } });
        t.call(() => ctx.sfx?.('ribbon'))
          .to(lp, { rotation: -70, x: -30, opacity: 0, transformOrigin: '100% 70%', duration: 0.45, ease: 'power2.in' }, 0)
          .to(rp, { rotation: 70, x: 30, opacity: 0, transformOrigin: '0% 70%', duration: 0.45, ease: 'power2.in' }, 0)
          .to(bow.querySelector('.kn'), { scale: 0, transformOrigin: '50% 50%', duration: 0.3 }, 0.2)
          .to(tl, { y: 40, opacity: 0, duration: 0.4 }, 0.15)
          .to(lb, { scaleX: 0, duration: 0.3 }, 0.32)
          .to(vb, { scaleY: 0, duration: 0.35, ease: 'power2.in' }, 0.32)
          .call(() => ctx.sfx?.('pop'), [], 0.62)
          .to(lid, { y: -H * 0.42, x: W * 0.32, rotation: 22, duration: 0.75, ease: 'power2.out' }, 0.62)
          .to(lid, { opacity: 0, duration: 0.35 }, 1.0)
          .set(clip, { zIndex: 2 }, 0.62)
          .call(() => burstAt(ctx, 0.1), [], 0.7)
          .to(ctx.card, { y: cardTop + rise, duration: 0.65, ease: 'power3.out' }, 0.72)
          .call(() => { sh.layer.appendChild(ctx.card); gsap.set(ctx.card, { zIndex: 6 }); ctx.sfx?.('whoosh'); }, [], 1.3)
          .to([box, inner, shadow], { y: H * 0.8, opacity: 0, duration: 0.7, ease: 'power2.in' }, 1.3)
          .to(ctx.card, { y: 0, scale: 1, duration: 1.0, ease: 'back.out(1.2)' }, 1.3)
          .call(() => ctx.sfx?.('chime'), [], 1.8);
      });
    },
  };
}

/* -------- curtain -------- */

function curtain(ctx: RevealCtx): RevealRun {
  const { W, H, d, reduced, thumb } = ctx;
  const sh = shell(ctx);
  const c = d.color, gold = d.accent;
  const pk = el('div', 'pk', sh.layer, { overflow: thumb ? 'visible' : 'visible' });
  placeCard(ctx.card, H * 0.02, 0.96);
  gsap.set(ctx.card, { transformOrigin: '50% 50%', y: 0, filter: 'brightness(.35)' });
  const pad = W * 0.03;
  const velvet = (flip: boolean) => `repeating-linear-gradient(90deg,${shade(c, -0.35)} 0,${shade(c, 0.06)} ${W * 0.035}px,${shade(c, 0.16)} ${W * 0.05}px,${shade(c, -0.12)} ${W * 0.085}px,${shade(c, -0.35)} ${W * 0.1}px),linear-gradient(${flip ? 270 : 90}deg,rgba(0,0,0,.35),transparent 30%)`;
  const half = W / 2 + pad * 2;
  const L = el('div', 'curt paper', pk, { left: -pad + 'px', width: half + 'px', background: velvet(false), backgroundBlendMode: 'normal', borderRadius: `0 0 ${W * 0.04}px 0`, boxShadow: '6px 0 14px rgba(0,0,0,.35)', zIndex: '3' });
  const R = el('div', 'curt paper', pk, { left: W / 2 - pad + 'px', width: half + 'px', background: velvet(true), borderRadius: `0 0 0 ${W * 0.04}px`, boxShadow: '-6px 0 14px rgba(0,0,0,.35)', zIndex: '3' });
  // Gold tie-back cords and a scalloped valance with fringe.
  const vh = H * 0.11;
  const val = el('div', 'val', pk, { height: vh + 'px', zIndex: '4', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.4))' });
  const n = 7, seg = 1000 / n;
  let p = `M0 0 H1000 V60`;
  for (let i = n - 1; i >= 0; i--) p += ` Q${(i + 0.5) * seg} 110 ${i * seg} 60`;
  val.innerHTML = svg(1000, 120, `<path d="${p} Z" fill="${shade(c, -0.05)}"/><path d="${p.replace('M0 0 H1000 V60', 'M1000 60')}" fill="none" stroke="${gold}" stroke-width="7"/><path d="M0 8 H1000" stroke="${shade(gold, 0.3)}" stroke-width="6"/>`);
  const spot = el('div', '', pk, { position: 'absolute', inset: '0', background: 'radial-gradient(60% 50% at 50% 45%,rgba(255,240,200,.32),transparent 70%)', opacity: '0', zIndex: '2', mixBlendMode: 'screen' });
  if (!reduced && !thumb) {
    sh.idle.push(gsap.to(L, { skewX: 0.8, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    sh.idle.push(gsap.to(R, { skewX: -0.8, duration: 2.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  }
  return {
    cardAt: reduced ? 0 : 0.35,
    destroy: sh.done,
    open() {
      if (reduced) { gsap.set(ctx.card, { filter: 'none' }); return quickOpen(ctx, sh, pk); }
      sh.kill();
      return new Promise<void>((res) => {
        const t = gsap.timeline({ onComplete: () => { sh.done(); res(); } });
        t.call(() => ctx.sfx?.('whoosh'))
          .to(L, { x: -W * 0.42, scaleX: 0.32, skewX: 6, transformOrigin: '0% 0%', duration: 1.25, ease: 'power3.inOut' }, 0)
          .to(R, { x: W * 0.42, scaleX: 0.32, skewX: -6, transformOrigin: '100% 0%', duration: 1.25, ease: 'power3.inOut' }, 0)
          .to(ctx.card, { filter: 'brightness(1)', scale: 1, duration: 1.2, ease: 'power2.out' }, 0.15)
          .to(spot, { opacity: 1, duration: 0.5 }, 0.3)
          .call(() => { ctx.sfx?.('chime'); burstAt(ctx); }, [], 0.9)
          .to(val, { y: -vh * 1.4, opacity: 0, duration: 0.6, ease: 'power2.in' }, 1.3)
          .to([L, R], { opacity: 0, duration: 0.5 }, 1.35)
          .to(spot, { opacity: 0, duration: 0.8 }, 1.4);
      });
    },
  };
}

/* -------- instant photo -------- */

function polaroid(ctx: RevealCtx): RevealRun {
  const { W, H, reduced, thumb } = ctx;
  const sh = shell(ctx);
  const side = 0.06, top = 0.06, bottom = 0.2;
  let fw = W * 0.92;
  let s0 = (fw * (1 - side * 2)) / W;
  let fh = fw * top + H * s0 + fw * bottom;
  if (fh > H * 0.98) { const k = (H * 0.98) / fh; fw *= k; s0 *= k; fh *= k; }
  const fx = (W - fw) / 2, fy = (H - fh) / 2;
  const pk = el('div', 'pk', sh.layer);
  // Frame, card and the undeveloped layer move together as one photo.
  const grp = el('div', 'pk', pk, { transformOrigin: '50% 50%' });
  const frame = el('div', 'pol', grp, { left: fx + 'px', top: fy + 'px', width: fw + 'px', height: fh + 'px' });
  const cap = el('div', 'cap', frame, { bottom: fw * bottom * 0.28 + 'px', fontSize: Math.max(12, fw * 0.07) + 'px' });
  cap.textContent = thumb ? '' : ctx.from ? `from ${ctx.from}` : 'for you';
  const cardX = fx + fw * side, cardY = fy + fw * top;
  grp.appendChild(ctx.card);
  gsap.set(ctx.card, { transformOrigin: '0% 0%', x: cardX, y: cardY, scale: s0, filter: 'brightness(.12) sepia(1) contrast(.8)' });
  const dev = el('div', 'dev', grp, { left: cardX + 'px', top: cardY + 'px', width: W * s0 + 'px', height: H * s0 + 'px', background: 'linear-gradient(160deg,#3b302a,#1d1714)' });
  el('div', 'sheen', dev);
  gsap.set(grp, { rotation: -3 });
  if (!reduced && !thumb) sh.idle.push(gsap.to(grp, { y: -6, rotation: -1.5, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  return {
    cardAt: 0,
    destroy: sh.done,
    open() {
      if (reduced) { gsap.set(ctx.card, { filter: 'none' }); gsap.set(dev, { opacity: 0 }); return quickOpen(ctx, sh, pk); }
      sh.kill();
      return new Promise<void>((res) => {
        const t = gsap.timeline({ onComplete: () => { sh.done(); res(); } });
        // Shake it like an instant photo, then it develops.
        t.call(() => ctx.sfx?.('paper'))
          .to(grp, { keyframes: [{ rotation: 4, x: 8, y: 0, duration: 0.1 }, { rotation: -5, x: -8, duration: 0.12 }, { rotation: 3, x: 5, duration: 0.12 }, { rotation: 0, x: 0, duration: 0.2 }] })
          .to(dev, { opacity: 0, duration: 1.8, ease: 'power1.inOut' }, 0.4)
          .to(ctx.card, { filter: 'brightness(1) sepia(0) contrast(1)', duration: 2.2, ease: 'power1.inOut' }, 0.4)
          .call(() => ctx.sfx?.('chime'), [], 2.0)
          .call(() => { sh.layer.appendChild(ctx.card); gsap.set(ctx.card, { zIndex: 6 }); }, [], 2.6)
          .to(frame, { opacity: 0, scale: 1.04, duration: 0.6, ease: 'power2.in' }, 2.6)
          .to(ctx.card, { x: 0, y: 0, scale: 1, duration: 0.9, ease: 'back.out(1.1)' }, 2.6)
          .call(() => burstAt(ctx), [], 2.9);
      });
    },
  };
}

/* -------- scratch-off -------- */

function scratch(ctx: RevealCtx): RevealRun {
  const { W, H, d, reduced, thumb } = ctx;
  const sh = shell(ctx);
  placeCard(ctx.card, 0, 1);
  const pk = el('div', 'pk', sh.layer);
  const cv = el('canvas', 'foil', pk, { left: '0', top: '0', width: W + 'px', height: H + 'px', borderRadius: Math.min(W, H) * 0.025 + 'px', zIndex: '5' }) as HTMLCanvasElement;
  const dpr = thumb ? 1 : Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const x = cv.getContext('2d', { willReadFrequently: true })!;
  const c = d.color;
  const holo = c.toLowerCase() === '#a9b8f0';
  const g = x.createLinearGradient(0, 0, cv.width, cv.height);
  if (holo) ['#c9b8ff', '#a9e6f0', '#f8d0f0', '#b8f0c8', '#f0e0a9', '#c9b8ff'].forEach((col, i, a) => g.addColorStop(i / (a.length - 1), col));
  else { g.addColorStop(0, shade(c, -0.12)); g.addColorStop(0.35, shade(c, 0.38)); g.addColorStop(0.55, shade(c, -0.05)); g.addColorStop(0.8, shade(c, 0.3)); g.addColorStop(1, shade(c, -0.15)); }
  x.fillStyle = g;
  x.fillRect(0, 0, cv.width, cv.height);
  // Brushed texture and glints.
  x.globalAlpha = 0.08;
  for (let i = 0; i < cv.height; i += 2 * dpr) { x.fillStyle = i % (4 * dpr) ? '#fff' : '#000'; x.fillRect(0, i, cv.width, dpr); }
  x.globalAlpha = 1;
  for (let i = 0; i < 26; i++) {
    const px = Math.random() * cv.width, py = Math.random() * cv.height, r = (1 + Math.random() * 2.5) * dpr;
    x.fillStyle = 'rgba(255,255,255,.75)';
    x.beginPath(); x.moveTo(px, py - r * 3); x.lineTo(px + r * 0.6, py); x.lineTo(px, py + r * 3); x.lineTo(px - r * 0.6, py); x.fill();
  }
  if (!thumb) {
    const ink = lum(c) > 0.4 ? 'rgba(30,28,40,.72)' : 'rgba(255,255,255,.9)';
    x.fillStyle = ink;
    x.textAlign = 'center';
    x.font = `700 ${Math.round(cv.width / 13)}px Outfit, system-ui, sans-serif`;
    x.fillText('Scratch to reveal', cv.width / 2, cv.height / 2);
    x.font = `500 ${Math.round(cv.width / 26)}px Outfit, system-ui, sans-serif`;
    x.fillText(ctx.from ? `A card from ${ctx.from}` : 'A card for you', cv.width / 2, cv.height / 2 + cv.width / 13);
  }
  x.globalCompositeOperation = 'destination-out';
  let opened = false, down = false, n = 0, lastX = 0, lastY = 0, lastSfx = 0;
  const r = cv.width / 10;
  const dust: HTMLElement[] = [];
  const at = (e: PointerEvent, first = false) => {
    const b = cv.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * cv.width, py = ((e.clientY - b.top) / b.height) * cv.height;
    x.lineCap = 'round';
    x.lineWidth = r * 2;
    x.beginPath();
    if (first) x.arc(px, py, r, 0, Math.PI * 2), x.fill();
    else { x.moveTo(lastX, lastY); x.lineTo(px, py); x.stroke(); }
    lastX = px; lastY = py;
    if (!reduced && Math.random() < 0.5 && dust.length < 40) {
      const dd = el('i', '', pk, { position: 'absolute', left: (px / cv.width) * W + 'px', top: (py / cv.height) * H + 'px', width: '3px', height: '3px', borderRadius: '1px', background: shade(c, Math.random() * 0.4 - 0.2), zIndex: '6' });
      dust.push(dd);
      gsap.to(dd, { y: 30 + Math.random() * 40, x: (Math.random() - 0.5) * 30, rotation: 180, opacity: 0, duration: 0.8, ease: 'power1.in', onComplete: () => { dd.remove(); dust.splice(dust.indexOf(dd), 1); } });
    }
    const now = performance.now();
    if (now - lastSfx > 90) { lastSfx = now; ctx.sfx?.('scratch'); }
    if (++n % 10 === 0) {
      const data = x.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, tot = 0;
      for (let i = 3; i < data.length; i += 4 * 37) { tot++; if (data[i] < 20) clear++; }
      if (clear / tot > 0.55) ctx.requestOpen?.();
    }
  };
  if (!thumb) {
    cv.onpointerdown = (e) => { if (opened) return; down = true; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; at(e, true); };
    cv.onpointermove = (e) => { if (down && !opened) at(e); };
    cv.onpointerup = cv.onpointercancel = () => { down = false; cv.style.cursor = 'grab'; };
  } else cv.style.pointerEvents = 'none';
  return {
    cardAt: -1,
    destroy: sh.done,
    open() {
      opened = true;
      return new Promise<void>((res) => {
        gsap.timeline({ onComplete: () => { sh.done(); res(); } })
          .to(cv, { opacity: 0, scale: reduced ? 1 : 1.03, duration: reduced ? 0.3 : 0.6, ease: 'power2.out' })
          .call(() => { ctx.sfx?.('chime'); burstAt(ctx); }, [], 0.1);
      });
    },
  };
}

/* ------------------------------------------------------------ sound */

/** Short synthesized effects for the reveal. Nothing is downloaded. */
export function makeSfx(getCtx: () => AudioContext | null) {
  let noiseBuf: AudioBuffer | null = null;
  const nz = (a: AudioContext) => {
    if (noiseBuf && noiseBuf.sampleRate === a.sampleRate) return noiseBuf;
    noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    return noiseBuf;
  };
  const noiseHit = (a: AudioContext, t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, peak: number, q = 1) => {
    const s = a.createBufferSource(); s.buffer = nz(a);
    const f = a.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(a.destination);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  };
  const tone = (a: AudioContext, t: number, f: number, dur: number, peak: number, type: OscillatorType = 'sine') => {
    const o = a.createOscillator(); o.type = type; o.frequency.value = f;
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  };
  return (name: Sfx) => {
    const a = getCtx();
    if (!a || a.state !== 'running') return;
    const t = a.currentTime + 0.01;
    switch (name) {
      case 'crack':
        noiseHit(a, t, 0.09, 'highpass', 2500, 1800, 0.5);
        tone(a, t, 140, 0.12, 0.25);
        noiseHit(a, t + 0.05, 0.06, 'bandpass', 3200, 2000, 0.25, 3);
        break;
      case 'paper':
        for (let i = 0; i < 5; i++) noiseHit(a, t + i * 0.06 + Math.random() * 0.03, 0.12, 'bandpass', 1400 + Math.random() * 1600, 900, 0.12, 0.8);
        break;
      case 'whoosh':
        noiseHit(a, t, 0.55, 'bandpass', 380, 2600, 0.16, 0.7);
        break;
      case 'ribbon':
        noiseHit(a, t, 0.35, 'bandpass', 3000, 1200, 0.1, 2);
        break;
      case 'pop':
        tone(a, t, 220, 0.12, 0.3);
        noiseHit(a, t, 0.08, 'lowpass', 1600, 400, 0.4);
        break;
      case 'scratch':
        noiseHit(a, t, 0.07, 'highpass', 4000, 3000, 0.05);
        break;
      case 'chime': {
        const notes = [1318.5, 1975.5, 2637];
        notes.forEach((f, i) => { tone(a, t + i * 0.09, f, 1.6, 0.06); tone(a, t + i * 0.09, f * 2.76, 0.6, 0.012); });
        break;
      }
    }
  };
}

/* ------------------------------------------------------------ celebration */

/**
 * A confetti cannon on a full-screen canvas: paper rectangles, circles and
 * curly streamers with flutter and air drag. `soft` is a quiet golden glow
 * for occasions like sympathy.
 */
export function celebrate(cv: HTMLCanvasElement, x: number, y: number, colors: string[], soft = false) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  cv.hidden = false;
  const ctx = cv.getContext('2d')!;
  type P = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; k: number; ph: number; z: number; life: number };
  const P: P[] = [];
  const add = (ox: number, oy: number, ang: number, spread: number, n: number, sp: number) => {
    for (let i = 0; i < n; i++) {
      const a = ang + (Math.random() - 0.5) * spread, v = sp * (0.5 + Math.random() * 0.8);
      const z = 0.55 + Math.random() * 0.75;
      P.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35, w: (5 + Math.random() * 5) * z, h: (8 + Math.random() * 9) * z, c: colors[(Math.random() * colors.length) | 0], k: soft ? 3 : Math.random() < 0.14 ? 2 : Math.random() < 0.25 ? 1 : 0, ph: Math.random() * 6.28, z, life: soft ? 1.6 + Math.random() * 1.4 : 9 });
    }
  };
  if (soft) {
    for (let i = 0; i < 60; i++) P.push({ x: x + (Math.random() - 0.5) * 300, y: y + (Math.random() - 0.5) * 260, vx: (Math.random() - 0.5) * 0.6, vy: -0.4 - Math.random() * 0.8, r: 0, vr: 0, w: 2 + Math.random() * 3, h: 0, c: '#ffe2a8', k: 3, ph: Math.random() * 6.28, z: 1, life: 1.8 + Math.random() * 1.6 });
  } else {
    add(x, y, -Math.PI / 2, Math.PI * 1.1, 110, 13);
    add(0, innerHeight, -Math.PI / 3, 0.5, 70, 22);
    add(innerWidth, innerHeight, (-Math.PI * 2) / 3, 0.5, 70, 22);
  }
  const t0 = performance.now();
  let last = t0;
  const step = (now: number) => {
    const dt = Math.min(2, (now - last) / 16.7); last = now;
    const age = (now - t0) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    let alive = 0;
    for (const p of P) {
      const pAge = age;
      if (pAge > p.life) continue;
      alive++;
      if (p.k === 3) {
        p.x += p.vx * dt + Math.sin(age * 2 + p.ph) * 0.3; p.y += p.vy * dt;
        const a = Math.sin(Math.min(1, pAge / 0.4) * Math.PI / 2) * Math.max(0, 1 - pAge / p.life);
        const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.w * 3);
        gr.addColorStop(0, `rgba(255,236,190,${0.9 * a})`); gr.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, p.w * 3, 0, 6.28); ctx.fill();
        continue;
      }
      p.vy += 0.33 * p.z * dt;
      const drag = p.k === 2 ? 0.95 : 0.975;
      p.vx *= Math.pow(drag, dt); p.vy *= Math.pow(drag, dt);
      if (p.vy > 3.2 * p.z) p.vy = 3.2 * p.z;
      p.x += (p.vx + Math.sin(age * 5 + p.ph) * 0.9 * p.z) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.y > innerHeight + 40) { p.life = 0; continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (4.2 - age) / 1.2));
      ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.strokeStyle = p.c;
      if (p.k === 0) { ctx.scale(1, Math.cos(age * 7 + p.ph)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      else if (p.k === 1) { ctx.scale(Math.cos(age * 6 + p.ph), 1); ctx.beginPath(); ctx.arc(0, 0, p.w * 0.45, 0, 6.28); ctx.fill(); }
      else {
        ctx.lineWidth = 2.2 * p.z; ctx.beginPath();
        for (let i = 0; i <= 12; i++) { const yy = (i - 6) * 2.6 * p.z; const xx = Math.sin(i * 0.9 + age * 8 + p.ph) * 4 * p.z; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
        ctx.stroke();
      }
      ctx.restore();
    }
    if (alive && age < 5) requestAnimationFrame(step); else { ctx.clearRect(0, 0, innerWidth, innerHeight); cv.hidden = true; }
  };
  requestAnimationFrame(step);
}
