// Writes dist/sitemap.xml and dist/robots.txt from the HTML pages that were
// actually built, and dist-adjacent .build/urls.json for IndexNow.
// Skips 404.html and any page marked noindex (user cards stay out).
import fs from 'node:fs';
import path from 'node:path';

const site = (process.env.PUBLIC_SITE_URL || 'https://yipeewish.space').replace(/\/+$/, '');
const dist = path.resolve('dist');
const today = new Date().toISOString().slice(0, 10);

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

const urls = [];
for (const file of walk(dist)) {
  const rel = path.relative(dist, file).split(path.sep).join('/');
  if (rel === '404.html') continue;
  const html = fs.readFileSync(file, 'utf8');
  if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html)) continue;
  const route = rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? `/${rel.slice(0, -'index.html'.length)}` : `/${rel}`;
  urls.push(site + route);
}
urls.sort((a, b) => a.length - b.length || a.localeCompare(b));
if (!urls.length) { console.error('sitemap: no indexable pages found'); process.exit(1); }

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
);
fs.writeFileSync(
  path.join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${site}/sitemap.xml\n`,
);
fs.mkdirSync('.build', { recursive: true });
fs.writeFileSync('.build/urls.json', JSON.stringify({ site, urls }, null, 2));
console.log(`sitemap: ${urls.length} URL(s)`);
