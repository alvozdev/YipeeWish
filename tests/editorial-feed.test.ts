import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GUIDES, guideImage, guidePath } from '../src/data/editorial';
import { renderEditorialFeed } from '../src/lib/editorial-feed';
import { TEMPLATES } from '../src/data/templates';
import { existsSync } from 'node:fs';

test('all public guides have canonical feed entries and an actual matching template', () => {
  const site = 'https://yipeewish.space';
  const source = renderEditorialFeed(site);
  assert.match(source, /<rss version="2\.0"/);
  assert.match(source, /<atom:link href="https:\/\/yipeewish\.space\/rss\.xml"/);
  assert.equal((source.match(/<item>/g) ?? []).length, GUIDES.length);
  assert.equal(new Set(GUIDES.map(g => g.slug)).size, GUIDES.length);
  for (const guide of GUIDES) {
    assert.match(guide.slug, /^[a-z0-9-]+$/);
    assert.ok(Number.isFinite(Date.parse(guide.published)));
    assert.ok(existsSync(new URL('../content/en/occasions/' + guide.occasion + '.json', import.meta.url)), guide.occasion);
    assert.ok(TEMPLATES.some(t => t.id === guide.template && t.occasion === guide.occasion), guide.template);
    const url = site + guidePath(guide.slug);
    assert.ok(source.includes(`<link>${url}</link>`));
    assert.ok(source.includes(`<guid isPermaLink="true">${url}</guid>`));
    assert.ok(source.includes(`<media:content url="${site + guideImage(guide.slug)}" medium="image" type="image/jpeg" width="1000" height="1500"/>`));
    assert.ok(source.includes(`<pubDate>${new Date(guide.published).toUTCString()}</pubDate>`));
  }
  assert.doesNotMatch(source, /[#?]manage=|\/group\/|\/card\/\?id=/);
});
