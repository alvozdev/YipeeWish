import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEMPLATE_BY_ID } from '../src/data/templates';

test('the Scroll Dive ships three distinct native Studio links with exact static posters', () => {
  const html = readFileSync(new URL('../preview/index.html', import.meta.url), 'utf8');
  const rail = html.match(/<ul class="hero-orbit" id="hero-rail"[^>]*>([\s\S]*?)<\/ul>/)?.[1];
  assert.ok(rail);
  assert.equal(html.match(/id="scroll-dive"/g)?.length, 1);
  const links = [...rail.matchAll(/href="\/\?t=([a-z0-9-]+)#editor"[^>]*><img [^>]*src="\/thumbs\/([a-z0-9-]+)\.webp"/g)];
  assert.equal(links.length, 3);
  assert.equal(new Set(links.map(([, id]) => id)).size, 3);
  for (const [, id, image] of links) {
    assert.equal(id, image);
    assert.ok(TEMPLATE_BY_ID.has(id), id);
  }
  assert.doesNotMatch(rail, /<canvas|<video/);
});

test('home leaves only the featured links and a nonvisual keyboard/live status', () => {
  const html = readFileSync(new URL('../preview/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /stat-(templates|occ|stk)|hero-rail-(count|prev|next)/);
  assert.match(html, /class="sr-only" id="hero-rail-status" role="status"/);
  assert.match(html, /touch-action:pan-y pinch-zoom/);
});
