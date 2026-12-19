// Renders the card thumbnails the static pages show (dist/thumbs/<id>.webp),
// with the same engine as the studio. Bundled and run by render-thumbs.mjs.
import { createCanvas, GlobalFonts, loadImage, Path2D as NPath2D, DOMMatrix as NDOMMatrix } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
(globalThis as any).Path2D = NPath2D;
(globalThis as any).DOMMatrix = NDOMMatrix;
(globalThis as any).__ywCanvas = (w: number, h: number) => createCanvas(w, h);
import { buildScene, TEMPLATES } from '../src/data/templates';
import { renderScene } from '../src/engine/render';
import { THUMB_TEMPLATES } from '../src/lib/pages';
import { recipientDedication } from '../src/data/recipient-editions';
import { GUIDES } from '../src/data/editorial';
import type { OccasionCopy } from '../src/lib/content';

const root = process.argv[2];
const out = path.join(root, 'dist/thumbs');
fs.mkdirSync(out, { recursive: true });

const fonts = JSON.parse(fs.readFileSync(path.join(root, 'src/data/fonts.json'), 'utf8'));
for (const f of fonts) {
  const dir = path.join(root, 'public/fonts', f.pkg);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir)) {
    if (/(latin|cyrillic|arabic|devanagari|thai)-(400|700)-normal\.woff2$/.test(file) && !file.includes('ext')) GlobalFonts.register(fs.readFileSync(path.join(dir, file)), f.family);
  }
}

const copy = new Map<string, OccasionCopy>();
const images = new Map<string, any>();
const W = 300; // 5:7 card -> 300 x 420
let n = 0;
const fullSize = new Set(THUMB_TEMPLATES().map((template) => template.id));
for (const t of TEMPLATES) {
  if (!copy.has(t.occasion)) copy.set(t.occasion, JSON.parse(fs.readFileSync(path.join(root, `content/en/occasions/${t.occasion}.json`), 'utf8')));
  const c = copy.get(t.occasion)!;
  const text = { headline: c.headlines[t.headlineIdx % c.headlines.length], subline: c.sublines[t.sublineIdx % c.sublines.length], lang: 'en', format: 'card' as const };
  const variants: { suffix: string; subline: string; recipient?: string }[] = [{ suffix: '', subline: text.subline }];
  if (t.premium) for (const [key, recipient] of Object.entries(c.recipients)) {
    const dedication = recipientDedication(key);
    if (dedication && recipient.title && recipient.intro && recipient.messages.length >= 8) {
      variants.push({ suffix: `--${key}`, subline: dedication, recipient: key });
    }
  }
  const scene = buildScene(t, text);
  const assets = new Map();
  for (const el of scene.elements as any[]) {
    if ((el.type === 'sticker' || el.type === 'image') && !assets.has(el.src)) {
      if (!images.has(el.src)) images.set(el.src, await loadImage(fs.readFileSync(path.join(root, 'public', el.src))));
      assets.set(el.src, images.get(el.src));
    }
  }
  // SEO and Premium covers retain their high-res images. Remaining Studio
  // variants only need small covers, not thousands of high-res downloads.
  const sc = (fullSize.has(t.id) ? W * 2 : 210) / scene.w;
  const canvas = createCanvas(Math.round(scene.w * sc), Math.round(scene.h * sc));
  // A moment into the animation, so entrance effects have settled.
  for (const variant of variants) {
    const file = path.join(out, `${t.id}${variant.suffix}.webp`);
    const edition = variant.suffix ? buildScene(t, { ...text, subline: variant.subline, recipient: variant.recipient }) : scene;
    renderScene(canvas.getContext('2d') as any, edition, { scale: sc, assets, t: 3.5 } as any);
    fs.writeFileSync(file, await canvas.encode('webp', 78));
    n++;
  }
}
console.log(`render-thumbs: ${n} thumbnails`);

// Portrait lead art for public guides and feed. This uses the actual rendered
// product cover, not a third-party mockup or a separate Pinterest data source.
const editorial = path.join(root, 'dist/editorial');
fs.mkdirSync(editorial, { recursive: true });
for (const weight of [400, 600, 700]) {
  GlobalFonts.register(fs.readFileSync(path.join(root, `dist/fonts/outfit/outfit-latin-${weight}-normal.woff2`)), 'Editorial Outfit');
}
for (const guide of GUIDES) {
  const canvas = createCanvas(1000, 1500), ctx = canvas.getContext('2d');
  const { field, ink, accent, inset } = guide.palette;
  const art = await loadImage(fs.readFileSync(path.join(out, guide.template + '.webp')));
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, 1000, 1500);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(35, 35, 930, 1430);
  ctx.fillStyle = accent;
  ctx.fillRect(84, 97, 34, 3);
  ctx.font = '600 23px "Editorial Outfit"';
  ctx.fillText(guide.pinKicker, 133, 107);
  ctx.fillStyle = ink;
  ctx.font = '700 81px "Editorial Outfit"';
  guide.pinTitle.forEach((line, i) => ctx.fillText(line, 81, 218 + 84 * i, 838));
  ctx.fillStyle = inset;
  ctx.beginPath();
  ctx.roundRect(86, 371, 828, 911, 22);
  ctx.fill();
  const scale = Math.min(560 / art.width, 810 / art.height);
  const w = art.width * scale, h = art.height * scale;
  const x = (1000 - w) / 2, y = 371 + (911 - h) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.clip();
  ctx.drawImage(art, x, y, w, h);
  ctx.restore();
  ctx.fillStyle = accent;
  ctx.font = '600 30px "Editorial Outfit"';
  ctx.fillText('YippeeWish', 90, 1391);
  ctx.fillStyle = ink;
  ctx.textAlign = 'right';
  ctx.font = '400 26px "Editorial Outfit"';
  ctx.fillText('READ THE GUIDE', 910, 1390);
  fs.writeFileSync(path.join(editorial, guide.slug + '.jpg'), await canvas.encode('jpeg', 88));
}
console.log(`render-thumbs: ${GUIDES.length} public guide covers`);
