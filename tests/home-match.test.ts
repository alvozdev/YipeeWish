import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { matchHomeBrief } from '../preview/home-match';
import { RECIPIENT_POSTERS } from '../preview/home-recipient-posters';

test('phrases resolve only to supported keys, in English and Russian', () => {
  assert.deepEqual(matchHomeBrief('A birthday wish for Mom'), { occasion: 'birthday', recipient: 'mom', style: undefined });
  assert.deepEqual(matchHomeBrief('Wedding card for my best friend, elegant'), { occasion: 'wedding', recipient: 'best-friend', style: 'editorial' });
  assert.deepEqual(matchHomeBrief('Премиум открытка маме с днём рождения'), { occasion: 'birthday', recipient: 'mom', style: 'premium' });
  assert.deepEqual(matchHomeBrief('unknown customer photo-like biography'), { occasion: undefined, recipient: undefined, style: 'photo' });
  assert.deepEqual(matchHomeBrief('moments and homework'), { occasion: undefined, recipient: undefined, style: undefined });
});
test('New Year wording recognizes whole Russian words, optional year, and nominative recipient', () => {
  for (const phrase of ['Новогодняя открытка для мамы', 'С Новым 2027 годом, мама!', 'New Year card for Mom']) {
    assert.deepEqual(matchHomeBrief(phrase), { occasion: 'new-year', recipient: 'mom', style: undefined });
  }
  assert.deepEqual(matchHomeBrief('С Новым годом, бабушка!'), { occasion: 'new-year', recipient: 'grandma', style: undefined });
  assert.equal(matchHomeBrief('Chinese New Year card, Mom').occasion, 'lunar-new-year');
  assert.equal(matchHomeBrief('Предновогодняя встреча').occasion, undefined);
});
test('filter controls precede the dynamic heading, with an ordinary crawlable directory link', () => {
  const html = readFileSync(new URL('../preview/index.html', import.meta.url), 'utf8');
  assert.match(html, /href="\/cards\/" id="match-browse"/);
  assert.ok(html.indexOf('id="match-query"') < html.indexOf('id="occ-title"'));
  assert.match(html, /<input id="match-words"(?![^>]*\bname=)/);
  assert.ok(RECIPIENT_POSTERS.birthday.split(' ').includes('mom'));
});
