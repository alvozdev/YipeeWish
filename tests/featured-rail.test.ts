import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEMPLATE_BY_ID } from '../src/data/templates';

test('the featured rail ships eight distinct native Studio links with exact static posters', () => {
  const html = readFileSync(new URL('../preview/index.html', import.meta.url), 'utf8');
  const rail = html.match(/<ul class="hero-rail" id="hero-rail" data-native-scroll>([\s\S]*?)<\/ul>/)?.[1];
  assert.ok(rail);
  const links = [...rail.matchAll(/href="\/\?t=([a-z0-9-]+)#editor"[^>]*><img [^>]*src="\/thumbs\/([a-z0-9-]+)\.webp"/g)];
  assert.equal(links.length, 8);
  assert.equal(new Set(links.map(([, id]) => id)).size, 8);
  for (const [, id, image] of links) {
    assert.equal(id, image);
    assert.ok(TEMPLATE_BY_ID.has(id), id);
  }
  assert.doesNotMatch(rail, /<canvas|<video/);
});
