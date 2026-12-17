import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OCCASIONS } from '../src/data/occasions';
import { premiumTemplatesFor, buildScene } from '../src/data/templates';
import { FORMATS, type FormatId } from '../src/engine/types';
import { validCard } from '../worker/share';

test('animated Premium scenes round-trip through the sharing validator in all formats', () => {
  for (const occasion of OCCASIONS) for (const template of premiumTemplatesFor(occasion.slug)) for (const format of Object.keys(FORMATS) as FormatId[]) {
    const scene = buildScene(template, { headline: 'Hello', subline: 'A wish for you', lang: 'en', format });
    assert(validCard({
      version: 1, scene, from: '', occasion: occasion.slug, palette: template.palette,
      delivery: { kind: 'envelope', color: '#fffaaa', accent: '#000000', liner: 'plain', seal: '' },
    }), `${template.id} / ${format}`);
    assert(scene.elements.filter((el) => el.type !== 'text' && el.anim).length >= 3, template.id);
  }
});

test('each edition has its own staged artwork motion', () => {
  const signatures = premiumTemplatesFor('birthday').map((template) => {
    const scene = buildScene(template, { headline: 'Hello', subline: 'A wish for you', lang: 'en' });
    return scene.elements.filter((el) => el.type === 'sticker').map((el) => [el.anim?.in, el.anim?.loop, el.anim?.delay]);
  });
  assert.equal(new Set(signatures.map((m) => JSON.stringify(m))).size, 4);
});
