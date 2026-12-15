// Dev tool: contact sheet of animation frames per template, for motion QA.
// Usage: npx tsx tools/render-frames.ts <out.png> <t1,t2,...> <templateId...>
import { createCanvas, GlobalFonts, loadImage, Path2D as NPath2D, DOMMatrix as NDOMMatrix } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
(globalThis as any).Path2D = NPath2D;
(globalThis as any).DOMMatrix = NDOMMatrix;
(globalThis as any).__ywCanvas = (w: number, h: number) => createCanvas(w, h);
const { TEMPLATE_BY_ID, buildScene } = await import('../src/data/templates');
const { renderScene } = await import('../src/engine/render');
const fonts = JSON.parse(fs.readFileSync('src/data/fonts.json', 'utf8'));
for (const f of fonts) {
  const dir = path.join('public/fonts', f.pkg);
  for (const file of fs.readdirSync(dir)) if (/(latin|cyrillic)-(400|700)-normal\.woff2$/.test(file) && !file.includes('ext')) GlobalFonts.register(fs.readFileSync(path.join(dir, file)), f.family);
}
const [out, ts, ...ids] = process.argv.slice(2);
const times = ts.split(',').map((x) => (x === 'inf' ? Infinity : +x));
const sc = 0.22;
const fmt = (process.env.FMT as any) ?? 'card';
const cells: { id: string; frames: any[] }[] = [];
let cw = 0, ch = 0;
for (const id of ids) {
  const t = TEMPLATE_BY_ID.get(id);
  if (!t) { console.error('missing', id); continue; }
  const c = JSON.parse(fs.readFileSync(`content/en/occasions/${t.occasion}.json`, 'utf8'));
  const scene = buildScene(t, { headline: c.headlines[t.headlineIdx % c.headlines.length], subline: c.sublines[t.sublineIdx % c.sublines.length], lang: 'en', format: fmt });
  const assets = new Map();
  for (const el of scene.elements) if ((el.type === 'sticker' || el.type === 'image') && !assets.has(el.src)) assets.set(el.src, await loadImage(fs.readFileSync('public' + el.src)));
  cw = Math.round(scene.w * sc); ch = Math.round(scene.h * sc);
  const frames = times.map((tt) => { const cv = createCanvas(cw, ch); renderScene(cv.getContext('2d') as any, scene, { t: tt, scale: sc, assets }); return cv; });
  cells.push({ id, frames });
}
const sheet = createCanvas(cw * times.length, ch * cells.length);
const sx = sheet.getContext('2d');
cells.forEach((c, r) => c.frames.forEach((f, k) => sx.drawImage(f as any, k * cw, r * ch)));
fs.writeFileSync(out, sheet.toBuffer('image/png'));
console.log('ok', cells.length, 'rows');
