// Dev tool: render templates to PNG with @napi-rs/canvas for visual QA.
// Usage: npx tsx tools/render-sample.ts <outDir> <templateId...>
import { createCanvas, GlobalFonts, loadImage, Path2D as NPath2D, DOMMatrix as NDOMMatrix } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
(globalThis as any).Path2D = NPath2D;
(globalThis as any).DOMMatrix = NDOMMatrix;
const { TEMPLATE_BY_ID, buildScene } = await import('../src/data/templates');
const { renderScene } = await import('../src/engine/render');
const fonts = JSON.parse(fs.readFileSync('src/data/fonts.json', 'utf8'));
for (const f of fonts) {
  const dir = path.join('public/fonts', f.pkg);
  for (const file of fs.readdirSync(dir)) if (/(latin|cyrillic|arabic|devanagari|thai)-(400|700)-normal\.woff2$/.test(file) && !file.includes('ext')) GlobalFonts.register(fs.readFileSync(path.join(dir, file)), f.family);
}
const [out, ...ids] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const lang = process.env.LANG_CODE ?? 'en';
for (const id of ids) {
  const t = TEMPLATE_BY_ID.get(id)!;
  const c = JSON.parse(fs.readFileSync(`content/${lang}/occasions/${t.occasion}.json`, 'utf8'));
  const scene = buildScene(t, { headline: c.headlines[t.headlineIdx % c.headlines.length], subline: c.sublines[t.sublineIdx % c.sublines.length], lang, format: (process.env.FMT as any) ?? 'card' });
  const assets = new Map();
  for (const el of scene.elements) if ((el.type === 'sticker' || el.type === 'image') && !assets.has(el.src)) assets.set(el.src, await loadImage(fs.readFileSync('public' + el.src)));
  const sc = 0.4;
  const canvas = createCanvas(Math.round(scene.w * sc), Math.round(scene.h * sc));
  renderScene(canvas.getContext('2d') as any, scene, { scale: sc, assets });
  fs.writeFileSync(path.join(out, `${id}.png`), canvas.toBuffer('image/png'));
}
console.log('done');
