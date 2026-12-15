// Fills {{SITE_URL}} and {{SITE_HOST}} in the built site (llms.txt, legal
// pages and any other static text) from PUBLIC_SITE_URL. See src/config/site.ts.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const DEFAULT_SITE_URL = 'https://yipeewish.space';
const url = (process.env.PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
const host = new URL(url).host;
const TEXT = new Set(['.html', '.txt', '.xml', '.json', '.md', '.js', '.webmanifest', '.ics']);

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (TEXT.has(extname(e.name))) yield p;
  }
}

let changed = 0;
for await (const f of walk('dist')) {
  const s = await readFile(f, 'utf8');
  if (!s.includes('{{SITE_')) continue;
  await writeFile(f, s.replaceAll('{{SITE_URL}}', url).replaceAll('{{SITE_HOST}}', host));
  changed++;
}
const left = [];
for await (const f of walk('dist')) if ((await readFile(f, 'utf8')).includes('{{SITE_')) left.push(f);
if (left.length) { console.error('postbuild: unfilled site tokens in', left); process.exit(1); }
console.log(`postbuild: site ${url} written into ${changed} files`);
