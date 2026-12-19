import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveRecipientLocale, recipientDate, recipientText, recipientOpening } from '../preview/recipient-locale';
import { REVEALS } from '../preview/reveal';

test('explicit language wins, then first supported browser preference, then English', () => {
  assert.equal(resolveRecipientLocale('en', ['ru-RU', 'en-US']), 'en');
  assert.equal(resolveRecipientLocale('ru', ['en-US']), 'ru');
  assert.equal(resolveRecipientLocale(null, ['fr-FR', 'ru-RU', 'en-US']), 'ru');
  assert.equal(resolveRecipientLocale(null, ['en-GB', 'ru']), 'en');
  assert.equal(resolveRecipientLocale(null, ['vi-VN']), 'en');
});

test('recipient dates use the interface language without mutating the instant', () => {
  const instant = new Date('2027-01-07T12:30:00Z');
  assert.match(recipientDate(instant, 'ru'), /января/);
  assert.match(recipientDate(instant, 'en'), /January/);
  assert.equal(instant.toISOString(), '2027-01-07T12:30:00.000Z');
});

test('all opening patterns have complete Russian guidance, including lantern release', () => {
  for (const style of REVEALS) {
    const ru = recipientOpening('ru', style);
    assert.match(ru.label, /[А-Яа-яё]/, style.id);
    assert.match(ru.hint, /[А-Яа-яё].*\.$/, style.id);
  }
  const lantern = REVEALS.find(s => s.id === 'lantern')!;
  assert.match(recipientOpening('ru', lantern).hint, /затем отпустите/);
  assert.match(recipientOpening('en', lantern).hint, /then release/);
  assert.equal(recipientText('ru', 'Open without gesture'), 'Просто открыть');
});
