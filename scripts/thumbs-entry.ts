// Renders the card thumbnails the static pages show (dist/thumbs/<id>.webp),
// with the same engine as the studio. Bundled and run by render-thumbs.mjs.
import { createCanvas, GlobalFonts, loadImage, Path2D as NPath2D, DOMMatrix as NDOMMatrix } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
(globalThis as any).Path2D = NPath2D;
(globalThis as any).DOMMatrix = NDOMMatrix;
(globalThis as any).__ywCanvas = (w: number, h: number) => createCanvas(w, h);
import { buildScene } from '../src/data/templates';
import { renderScene } from '../src/engine/render';
import { THUMB_TEMPLATES } from '../src/lib/pages';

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

const copy = new Map<string, any>();
const images = new Map<string, any>();
const W = 300; // 5:7 card -> 300 x 420
let n = 0;
for (const t of THUMB_TEMPLATES()) {
  const file = path.join(out, `${t.id}.webp`);
  if (!copy.has(t.occasion)) copy.set(t.occasion, JSON.parse(fs.readFileSync(path.join(root, `content/en/occasions/${t.occasion}.json`), 'utf8')));
  const c = copy.get(t.occasion);
  const scene = buildScene(t, { headline: c.headlines[t.headlineIdx % c.headlines.length], subline: c.sublines[t.sublineIdx % c.sublines.length], lang: 'en', format: 'card' });
  const assets = new Map();
  for (const el of scene.elements as any[]) {
    if ((el.type === 'sticker' || el.type === 'image') && !assets.has(el.src)) {
      if (!images.has(el.src)) images.set(el.src, await loadImage(fs.readFileSync(path.join(root, 'public', el.src))));
      assets.set(el.src, images.get(el.src));
    }
  }
  const sc = (W * 2) / scene.w; // 2x for sharp screens; displayed at 300 px wide
  const canvas = createCanvas(Math.round(scene.w * sc), Math.round(scene.h * sc));
  // A moment into the animation, so entrance effects have settled.
  renderScene(canvas.getContext('2d') as any, scene, { scale: sc, assets, t: 3.5 } as any);
  fs.writeFileSync(file, await canvas.encode('webp', 78));
  n++;
}
console.log(`render-thumbs: ${n} thumbnails`);
