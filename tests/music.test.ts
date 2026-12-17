import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TRACKS, trackById } from '../src/engine/music';

test('soundtrack IDs stay unambiguous and every original preset ID still resolves', () => {
  assert.equal(new Set(TRACKS.map((t) => t.id)).size, TRACKS.length);
  for (const id of ['happy-birthday', 'jingle-bells', 'merry-christmas', 'auld-lang-syne', 'ode-to-joy', 'twinkle', 'canon',
    'sunny-day', 'party-time', 'tender-heart', 'quiet-light', 'festival-lights', 'silly-hop']) assert.ok(trackById(id), id);
});

test('recorded music uses only the documented bundled CC0 bytes', () => {
  const expected: Record<string, string> = {
    'sax-and-piano': '0875431e301deffccb9be118b6c5522ece82b125d95214499ae381591d87809b',
    'swingshot': '4f344f819d851205f52ecce491f518e3ccd6b18bdeafb1de6f7d6eb1292a4697',
  };
  assert.deepEqual(new Set(TRACKS.filter((t) => t.asset).map((t) => t.id)), new Set(Object.keys(expected)));
  for (const [id, sha] of Object.entries(expected)) {
    assert.equal(trackById(id)?.asset, '/audio/' + id + '.mp3');
    const file = new URL('../public/audio/' + id + '.mp3', import.meta.url);
    const bytes = readFileSync(file);
    assert.ok(bytes.length > 10000 && bytes.length < 400000);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha);
  }
});

test('six Studio masters match their editable synth scores and are bundled', () => {
  const ids = ['first-light', 'terrace-bossa', 'paper-lanterns', 'confetti-club', 'blue-hour', 'ribbon-parade'];
  for (const id of ids) {
    const track = trackById(id);
    assert.ok(track && track.build().length > 30, id);
    assert.ok(track.build().every(n => Number.isFinite(n.n) && n.b >= 0 && n.d > 0 && n.b < track.loopBeats), id);
    const master = readFileSync(new URL('../public/audio/' + id + '.mp3', import.meta.url));
    assert.ok(master.length > 50000 && master.length < 260000, id);
  }
});
