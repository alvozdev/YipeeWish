import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { OCCASIONS } from '../src/data/occasions';
import { TEMPLATES, TEMPLATE_BY_ID, buildScene, premiumTemplatesFor, premiumTitle } from '../src/data/templates';
import { FORMATS, type FormatId } from '../src/engine/types';
import { BUNDLED_ART } from '../src/lib/shared-card';

test('all occasions offer four separately editable Premium scenes in every format', () => {
  assert.equal(TEMPLATE_BY_ID.size, TEMPLATES.length);
  for (const occ of OCCASIONS) {
    const styles = premiumTemplatesFor(occ.slug);
    assert.equal(styles.length, 4, occ.slug);
    assert.equal(new Set(styles.map(premiumTitle)).size, 4);
    for (const t of styles) for (const format of Object.keys(FORMATS) as FormatId[]) {
      const scene = buildScene(t, { headline: 'Hello', subline: 'A wish for you', lang: 'en', format });
      const art = scene.elements.find((el) => el.id === 'main');
      assert.equal(art?.type, 'sticker', t.id);
      if (art?.type !== 'sticker') throw new Error(`Artwork missing on ${t.id}`);
      assert.match(art.src, /^\/stickers\/(atelier|folio|folio-occasions)\/.+\.svg$/);
      assert(BUNDLED_ART.test(art.src));
      assert(existsSync(new URL(`../public${art.src}`, import.meta.url)), art.src);
      const mount = scene.elements.find((el) => el.id === 'artwork-mount');
      assert(mount?.type === 'sticker' && mount.src === `/stickers/studio/${t.premium}.svg`);
      assert(BUNDLED_ART.test(mount.src));
      assert(existsSync(new URL(`../public${mount.src}`, import.meta.url)), mount.src);
      assert(scene.elements.some((e) => e.type === 'text' && e.id === 'headline' && e.text === 'Hello'));
      assert(scene.elements.some((e) => e.type === 'text' && e.id === 'subline' && e.text === 'A wish for you'));
    }
  }
});
