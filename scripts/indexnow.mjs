// Tells IndexNow search engines (Bing, Yandex and others) about the site's
// pages after a production deploy. Reads .build/urls.json from scripts/sitemap.mjs.
// The key is public by design: it is served at /<key>.txt to prove we own the host.
// Never fails the deploy: any error is logged and the script exits 0.
import fs from 'node:fs';

const KEY = '2f9db4ddf4244fd7f22817280a994ff6';
const branch = process.env.WORKERS_CI_BRANCH;
if (branch && branch !== 'main') { console.log(`indexnow: skipped on branch ${branch}`); process.exit(0); }

try {
  const { site, urls } = JSON.parse(fs.readFileSync('.build/urls.json', 'utf8'));
  const host = new URL(site).host;
  const body = { host, key: KEY, keyLocation: `${site}/${KEY}.txt`, urlList: urls.slice(0, 10000) };
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  });
  console.log(`indexnow: ${urls.length} URL(s) for ${host}, answer ${res.status}`);
} catch (err) {
  console.log('indexnow: not sent:', err?.message ?? err);
}
