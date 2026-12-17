import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { FORMATS, type FormatId } from '../src/engine/types';
import { OCCASIONS } from '../src/data/occasions';
import { premiumMotif } from '../src/data/premium';
import { buildScene, premiumTemplatesFor } from '../src/data/templates';

test('every Premium occasion has its own bundled illustration, independent of wording', () => {
  const illustrations = OCCASIONS.map(({ slug }) => {
    const art = premiumMotif(slug);
    assert.ok(art, slug);
    assert.ok(existsSync(new URL(`../public/stickers/${art}.svg`, import.meta.url)), slug);
    return art;
  });
  assert.equal(new Set(illustrations).size, OCCASIONS.length);
});

test('recipient editions differ in actual artwork, with clear text space in every format', () => {
  const recipients = ['mom','dad','wife','husband','girlfriend','boyfriend','friend','best-friend','sister','brother','grandma','grandpa','son','daughter','kid','coworker','boss','team','teacher'];
  for (const template of premiumTemplatesFor('birthday')) for (const format of Object.keys(FORMATS) as FormatId[]) {
    const art = new Set<string>();
    for (const recipient of recipients) {
      const scene = buildScene(template, { headline: 'Same title', subline: 'Same wish', lang: 'en', format, recipient });
      const card = scene.elements.find(e => e.id === 'recipient-artwork');
      assert.ok(card && card.type === 'sticker', recipient);
      assert.ok(card.x - card.w / 2 > 0 && card.x + card.w / 2 < scene.w);
      assert.ok(card.y - card.h / 2 > 0 && card.y + card.h / 2 < scene.h);
      const h = scene.elements.find(e => e.id === 'headline');
      const sub = scene.elements.find(e => e.id === 'subline');
      assert.ok(h && sub && h.y + h.h / 2 < sub.y - sub.h / 2);
      art.add(card.src);
    }
    assert.equal(art.size, recipients.length, format + ' ' + template.id);
  }
});
