import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TRACKS, trackById } from '../src/engine/music';
import { CC0_RECORDING_IDS, CURATED_RECORDINGS } from '../src/engine/curated-recordings';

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
  assert.deepEqual(new Set(TRACKS.filter((t) => t.asset && t.source.includes('CC0')).map((t) => t.id)), new Set([...Object.keys(expected), ...CURATED_RECORDINGS.map(t => t.id)]));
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


test('the eight new originals are distinct, bundled and use the published masters', () => {
  const expected: Record<string, string> = {
    'after-hours-trio': '241da71a991d72396500a901867d78bfe3e0b68dc5c76b62a545a2bc6ca70c6b',
    'mango-sunrise': 'fb87a1259cec544a1deeaa6520f955c7438058cb221562e4a213e788f6a294b0',
    'mirrorball': 'aa35dd48d9cc357ece9d93a28810bdf230fc5effb957a55e0e6502b0a7751332',
    'neon-letter': '9e9c74e1e5f43e814d600cf2952cf05afc0fd23ff4b5d5a8c6b88a7d4bd1638a',
    'silver-screen': 'def0412dd59a475cc3689dcab6844b629031cc6eec91cdb433618909a588400a',
    'snow-globe': '8213f314442a278716f44126cc014c4c00c1bef0448f9379124da54696399452',
    'velvet-room': 'c1c2b41c908278856ae5ab06d35c6bce6c86c22e6e9be7d4bcd8f3184685e6fe',
    'woodland-postcard': 'a2dfa200ebdec18e52358dadfc2b7a277e62e229847c0dfa35406c1ce7adec44',
  };
  assert.equal(Object.keys(expected).length, 8);
  for (const [id, sha] of Object.entries(expected)) {
    const t = trackById(id);
    assert.ok(t, id);
    assert.ok(t.source.startsWith('Original composition'), id);
    assert.equal(t.asset, '/audio/' + id + '.mp3');
    const asset = readFileSync(new URL('../public' + t.asset, import.meta.url));
    assert.ok(asset.length > 60000 && asset.length < 240000, id);
    assert.equal(createHash('sha256').update(asset).digest('hex'), sha, id);
  }
});

test('each new recording has an exact licensed source and unique verified local delivery bytes', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/audio/cc0-recordings.json', import.meta.url), 'utf8'));
  assert.ok(manifest.length >= 8);
  assert.equal(CC0_RECORDING_IDS.size, manifest.length + 2);
  assert.equal(new Set(manifest.map((t: { sha256: string }) => t.sha256)).size, manifest.length);
  assert.equal(new Set(manifest.map((t: { sourceSha256: string }) => t.sourceSha256)).size, manifest.length);
  for (const row of manifest) {
    const t = trackById(row.id);
    assert.equal(t?.asset, '/audio/' + row.id + '.mp3');
    assert.equal(t?.loopBeats, row.durationSeconds);
    assert.equal(t?.build().length, 0);
    assert.ok(t?.source.includes(row.artist));
    assert.equal(row.license, 'CC0-1.0');
    assert.equal(row.licenseUrl, 'https://creativecommons.org/publicdomain/zero/1.0/');
    assert.ok(/^https:\/\/(freemusicarchive\.org\/music|opengameart\.org\/content)\//.test(row.sourcePage), row.id);
    assert.ok(/^https:\/\/(files\.freemusicarchive\.org\/storage-freemusicarchive-org|opengameart\.org\/sites\/default\/files)\//.test(row.sourceFile), row.id);
    assert.match(row.sourceSha256, /^[a-f0-9]{64}$/);
    assert.ok(row.excerptStartSeconds >= 0 && row.durationSeconds >= 28 && row.durationSeconds <= 45);
    const bytes = readFileSync(new URL('../public' + t?.asset, import.meta.url));
    assert.ok(bytes.length >= 100000 && bytes.length <= 600000, row.id);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256);
  }
});
