// Builds the card studio (preview/main.ts + preview/index.html) into dist/ as
// the home page, until the Astro pages replace it. Runs after `astro build`,
// before postbuild.mjs fills in {{SITE_URL}}.
// The admin preview (preview/admin.*) is never built here: it has no sign-in
// and must not be public.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });

// Only PUBLIC_* values reach the browser.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => k.startsWith('PUBLIC_')),
);

await build({
  entryPoints: [path.join(root, 'preview/main.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  outfile: path.join(dist, 'app.js'),
  define: { 'import.meta.env': JSON.stringify(env) },
  logLevel: 'warning',
});

const groupDir = path.join(dist, 'group');
fs.mkdirSync(groupDir, { recursive: true });
fs.copyFileSync(path.join(root, 'preview/group.html'), path.join(groupDir, 'index.html'));
await build({
  entryPoints: [path.join(root, 'preview/group.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  outfile: path.join(dist, 'group.js'),
  logLevel: 'warning',
});

// UI font (Outfit, OFL), self-hosted. Card fonts are in /fonts/fonts.css.
const outfitPkg = path.join(root, 'node_modules/@fontsource/outfit');
const outfitDir = path.join(dist, 'fonts/outfit');
fs.mkdirSync(outfitDir, { recursive: true });
fs.copyFileSync(path.join(outfitPkg, 'LICENSE'), path.join(outfitDir, 'LICENSE.txt'));
let outfitCss = '';
for (const wt of [400, 500, 600, 700]) {
  const src = fs.readFileSync(path.join(outfitPkg, `${wt}.css`), 'utf8');
  for (const block of src.match(/@font-face\s*{[^}]+}/g) ?? []) {
    const file = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/)?.[1];
    if (!file) continue;
    fs.copyFileSync(path.join(outfitPkg, 'files', file), path.join(outfitDir, file));
    const range = block.match(/unicode-range:\s*([^;]+);/)?.[1];
    outfitCss += `@font-face{font-family:'Outfit';font-style:normal;font-display:swap;font-weight:${wt};src:url(/fonts/outfit/${file}) format('woff2');${range ? `unicode-range:${range};` : ''}}\n`;
  }
}
fs.writeFileSync(path.join(dist, 'fonts/outfit.css'), outfitCss);

const description =
  'Make a free greeting card or video greeting in minutes. Pick a design, edit right on the card, add effects, stickers, photos and music, and download PNG, PDF, MP4 or GIF. No signup, no watermark, no ads.';

let html = fs.readFileSync(path.join(root, 'preview/index.html'), 'utf8');
const swaps = [
  // No third-party font requests: fonts are served from our own domain.
  [/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n?/, ''],
  [/<link rel="stylesheet" href="%FONTS%">/, '<link rel="stylesheet" href="/fonts/outfit.css">\n<link rel="stylesheet" href="/fonts/fonts.css">'],
  [/<title>[^<]*<\/title>/, `<title>YippeeWish: free greeting cards and video greetings</title>\n<meta name="description" content="${description}">\n<link rel="canonical" href="{{SITE_URL}}/">\n<meta property="og:title" content="YippeeWish: free greeting cards and video greetings">\n<meta property="og:description" content="${description}">\n<meta property="og:url" content="{{SITE_URL}}/">\n<meta property="og:type" content="website">`],
  [/<meta name="claude:search"[^>]*>\n?/, ''],
  [/\s*<span class="note-pill">Preview build<\/span>/, ''],
];
for (const [re, to] of swaps) {
  if (!re.test(html)) throw new Error(`build-app: pattern not found: ${re}`);
  html = html.replace(re, to);
}
if (html.includes('fonts.googleapis') || html.includes('%FONTS%')) throw new Error('build-app: third-party font link left');
fs.writeFileSync(path.join(dist, 'index.html'), html);
const cardDir = path.join(dist, 'card');
fs.mkdirSync(cardDir, { recursive: true });
fs.writeFileSync(path.join(cardDir, 'index.html'), html
  .replace(/<title>[\s\S]*?<meta property="og:type" content="website">/, '<title>A card for you · YippeeWish</title>\n<meta name="robots" content="noindex, nofollow">\n<meta name="referrer" content="no-referrer">\n<meta property="og:title" content="A card for you · YippeeWish">\n<meta property="og:description" content="Open your greeting card.">')
  .replace('src="app.js"', 'src="/app.js"'));

fs.writeFileSync(
  path.join(dist, '404.html'),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Page not found · YippeeWish</title><link rel="stylesheet" href="/fonts/outfit.css"><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;font-family:Outfit,system-ui,sans-serif;background:#fafafa;color:#18181b;text-align:center;padding:24px}a{display:inline-block;margin-top:16px;padding:12px 22px;border-radius:999px;background:#E8615A;color:#fff;text-decoration:none;font-weight:600}</style></head><body><main><h1>This page doesn't exist</h1><p>The card or page may have moved.</p><a href="/">Make a free card</a></main></body></html>\n`,
);

console.log('build-app: index.html, app.js, 404.html, Outfit font');
