import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encode } from 'jpeg-js';
import QRCode from 'qrcode';
import worker, { validCard } from '../worker/share';
import { buildScene, TEMPLATES } from '../src/data/templates';
import { DELIVERY_KINDS } from '../src/lib/delivery-kinds';
import { defaultDelivery } from '../preview/reveal';
import { CARD_LIFE, MAX_CARD_BYTES, cardUrl } from '../src/lib/shared-card';

const origin = 'https://cards.example.test';
const sample = () => ({
  version: 1,
  occasion: 'birthday',
  palette: TEMPLATES[0].palette,
  scene: buildScene(TEMPLATES[0], { headline: 'С днём рождения!', subline: 'Chúc mừng sinh nhật!', lang: 'en', format: 'card' }),
  from: 'Sam',
  delivery: defaultDelivery('birthday'),
});
const setup = () => {
  const stored = new Map<string, string>();
  const versions = new Map<string, string>();
  let version = 0;
  const env = {
    SHARE_CARDS: {
      get: async (key: string) => {
        const value = stored.get(key), etag = versions.get(key);
        return value != null ? { etag, text: async () => value } : null;
      },
      put: async (key: string, value: string, opts?: { onlyIf: { etagMatches?: string; etagDoesNotMatch?: string } }) => {
        if (opts?.onlyIf.etagMatches && versions.get(key) !== opts.onlyIf.etagMatches) return null;
        if (opts?.onlyIf.etagDoesNotMatch === "*" && stored.has(key)) return null;
        stored.set(key, value);
        const etag = String(++version);
        versions.set(key, etag);
        return { etag };
      },
      delete: async (key: string) => { stored.delete(key); },
    },
    SHARE_WRITE_LIMIT: { limit: async (_: { key: string }) => ({ success: true }) },
    ASSETS: { fetch: async () => new Response('static') },
  };
  const call = (path: string, method = 'GET', payload?: unknown, headers: Record<string, string> = {}) =>
    worker.fetch(new Request(origin + path, { method, headers: {
      Origin: origin, ...(payload != null ? { 'Content-Type': 'application/json' } : {}), ...headers,
    }, body: payload == null ? undefined : JSON.stringify(payload) }), env);
  return { stored, env, call };
};

test('default cards from every template can be shared', () => {
  for (const t of TEMPLATES) {
    const card = { ...sample(), occasion: t.occasion, palette: t.palette, delivery: defaultDelivery(t.occasion),
      scene: buildScene(t, { headline: 'Hello!', subline: 'For you', lang: 'en', format: 'card' }) };
    assert.ok(validCard(card), 'rejected ' + t.id);
  }
});

test('old and new opening styles round-trip through published recipient links', async () => {
  const { call } = setup();
  assert.equal(new Set(DELIVERY_KINDS).size, 25);
  for (const kind of DELIVERY_KINDS) {
    const card = sample();
    card.delivery.kind = kind;
    const response = await call('/api/cards', 'POST', { card });
    assert.equal(response.status, 201, kind);
    const { id } = await response.json();
    const loaded = await (await call('/api/cards/' + id)).json();
    assert.equal(loaded.card.delivery.kind, kind);
  }
  assert.equal(validCard({ ...sample(), delivery: { ...sample().delivery, kind: 'not-a-delivery' } }), false);
});

test('30 seconds survives a real sharing-handler round trip, with the v1 cap intact', async () => {
  const { call } = setup();
  const card = sample();
  card.scene.duration = 30;
  const result = await call('/api/cards', 'POST', { card });
  assert.equal(result.status, 201);
  const { id } = await result.json();
  const loaded = await (await call('/api/cards/' + id)).json();
  assert.equal(loaded.card.scene.duration, 30);
  for (const duration of [0, 31, '30']) {
    assert.equal(validCard({ ...card, scene: { ...card.scene, duration } }), false);
  }
});

test('create, view without credentials, report, and revoke with the private key', async () => {
  const { call, stored } = setup();
  const card = sample();
  const result = await call('/api/cards', 'POST', { card });
  assert.equal(result.status, 201);
  const { id, deleteToken } = await result.json();
  assert.match(id, /^[a-f0-9]{32}$/);
  assert.match(deleteToken, /^[a-f0-9]{32}$/);
  assert.notEqual(id, deleteToken);
  assert.equal(cardUrl(id, origin), origin + '/card/?id=' + id);
  const path = '/api/cards/' + id;
  assert.ok(!stored.get('cards/' + id)?.includes(deleteToken), 'do not store the raw management key');
  const recipient = await call(path);
  assert.equal(recipient.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.equal(recipient.headers.get('Cache-Control'), 'private, no-store');
  const data = await recipient.json();
  assert.deepEqual(data.card, JSON.parse(JSON.stringify(card)));
  assert.equal(data.deleteToken, undefined);
  assert.equal(data.deleteHash, undefined);
  assert.equal((await call(path + '/report', 'POST', { reason: 'spam' })).status, 400);
  assert.equal((await call(path + '/report', 'POST', { reason: 'scam' })).status, 204);
  assert.equal([...stored.keys()].filter((key) => key.startsWith('reports/' + id)).length, 1);
  assert.equal((await call(path, 'DELETE', undefined, { Authorization: 'Bearer ' + '0'.repeat(32) })).status, 404);
  assert.equal((await call(path, 'DELETE', undefined, { Authorization: 'Bearer ' + deleteToken })).status, 204);
  assert.equal((await call(path)).status, 404);
});

test('a scheduled card returns no scene before opening, and expired links do not open', async () => {
  const { call, stored } = setup();
  const opensAt = Date.now() + 60_000;
  const created = await call('/api/cards', 'POST', { card: sample(), opensAt });
  const { id, expiresAt } = await created.json();
  assert.ok(expiresAt >= Date.now() + CARD_LIFE - 2000);
  const path = '/api/cards/' + id, key = 'cards/' + id;
  assert.deepEqual(await (await call(path)).json(), { locked: true, opensAt });
  const data = JSON.parse(stored.get(key)!);
  stored.set(key, JSON.stringify({ ...data, opensAt: Date.now() - 1 }));
  assert.ok((await (await call(path)).json()).card);
  stored.set(key, JSON.stringify({ ...data, expiresAt: Date.now() - 1 }));
  assert.equal((await call(path)).status, 404);
});

test('writes enforce origins, rate and size limits and reject external links and assets', async () => {
  const { call, env } = setup();
  assert.equal((await call('/api/cards', 'POST', { card: sample() }, { Origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await call('/api/cards', 'POST', { filler: 'x'.repeat(MAX_CARD_BYTES) })).status, 413);
  assert.equal((await call('/api/cards', 'POST', { card: { ...sample(), from: 'example.com' } })).status, 400);
  const card = sample();
  card.scene.elements.push({ type: 'image', id: 'photo2', src: 'https://example.com/photo.jpg', x: 5, y: 10, w: 50, h: 50 });
  assert.equal((await call('/api/cards', 'POST', { card })).status, 400);
  env.SHARE_WRITE_LIMIT.limit = async () => ({ success: false });
  assert.equal((await call('/api/cards', 'POST', { card: sample() })).status, 429);
});

test('a normal JPEG is accepted; an uploaded JPEG containing a QR is not', async () => {
  const card = sample();
  const qr = QRCode.create('https://example.com/', { errorCorrectionLevel: 'M' }).modules;
  const width = (qr.size + 8) * 5;
  const rgb = new Uint8Array(width * width * 4).fill(255);
  const url = () => 'data:image/jpeg;base64,' + Buffer.from(encode({ data: rgb, width, height: width }, 85).data).toString('base64');
  const photo = { type: 'image' as const, id: 'uploaded', x: 50, y: 50, w: 80, h: 80, src: url() };
  card.scene.elements.push(photo);
  assert.equal(validCard(card), true);
  for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) {
    if (!qr.get(y, x)) continue;
    for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) {
      const i = (((y + 4) * 5 + dy) * width + (x + 4) * 5 + dx) * 4;
      rgb.fill(0, i, i + 3);
    }
  }
  photo.src = url();
  assert.equal(validCard(card), false);
  assert.equal((await setup().call('/api/cards/photo-check', 'POST', { photo: photo.src })).status, 400);
});

test('group invitation and recipient links are independent and finish freezes a private set of signatures', async () => {
  const { call } = setup();
  const created = await call('/api/cards', 'POST', { card: sample(), group: true });
  assert.equal(created.status, 201);
  const { inviteId, organizerId, organizerToken, recipientId } = await created.json();
  assert.notEqual(inviteId, organizerId);
  assert.equal(recipientId, undefined);
  const organizer = '/api/cards/' + organizerId, invite = '/api/cards/' + inviteId + '/invite';
  const admin = { Authorization: 'Bearer ' + organizerToken };
  assert.equal((await call(invite.replace('/invite',''))).status, 404);
  assert.equal((await call(organizer)).status, 404);
  assert.equal((await call(organizer + '/organize')).status, 404);
  assert.deepEqual(await (await call(invite)).json(), { status: 'collecting' });
  assert.equal((await call(organizer + '/finish','POST', undefined, admin)).status, 409);
  const first = { name: 'A', message: 'Bonne fête !', requestId: '1'.repeat(32) };
  const second = { name: 'Б', message: 'С праздником!', requestId: '2'.repeat(32) };
  assert.deepEqual((await Promise.all([call(invite,'POST',first), call(invite,'POST',second)])).map((r) => r.status), [201,201]);
  assert.equal((await call(invite,'POST',first)).status, 200);
  assert.equal((await call(invite,'POST',{...second, message:'example.com'})).status, 400);
  const data = await (await call(organizer + '/organize','GET',undefined,admin)).json();
  assert.equal(data.notes.length, 2);
  assert.ok(!('card' in data));
  assert.ok(!('requestId' in data.notes[0]));
  const removeId = data.notes.find(({ name }: { name: string }) => name === 'A').id;
  assert.equal((await call(organizer + '/remove','POST',{ id: removeId },admin)).status,200);
  assert.equal((await call(invite,'POST',first)).status,200);
  assert.equal((await call(organizer + '/finish','POST',undefined,admin)).status,200);
  assert.deepEqual(await (await call(invite)).json(), { status: 'published' });
  assert.equal((await call(invite,'POST',{...first, requestId:'3'.repeat(32)})).status,409);
  const received = await (await call(organizer)).json();
  assert.deepEqual(received.signatures,[{name:'Б',message:'С праздником!'}]);
  assert.equal(received.card.from,'Sam');
  assert.equal((await call(organizer + '/organize','DELETE',undefined,admin)).status,204);
  assert.equal((await call(organizer)).status,404);
  assert.equal((await call(invite)).status,404);
});

test('group signatures remain hidden behind a scheduled opening and expiry', async () => {
  const { call, stored } = setup();
  const opensAt = Date.now() + 60_000;
  const { inviteId, organizerId, organizerToken } = await (await call('/api/cards','POST',{ card: sample(), group: true, opensAt })).json();
  const organizer = '/api/cards/' + organizerId, invite = '/api/cards/' + inviteId + '/invite';
  const admin = { Authorization: 'Bearer ' + organizerToken };
  assert.equal((await call(invite,'POST',{name:'A',message:'Hello',requestId:'a'.repeat(32)})).status,201);
  assert.equal((await call(organizer + '/finish','POST',undefined,admin)).status,200);
  assert.deepEqual(await (await call(organizer)).json(), { locked: true, opensAt });
  const key = 'cards/' + organizerId, saved = JSON.parse(stored.get(key)!);
  stored.set(key, JSON.stringify({ ...saved, expiresAt: Date.now() - 1 }));
  assert.equal((await call(invite)).status,404);
  assert.equal((await call(organizer)).status,404);
});

test('only opted-in open invitations show the exact card and visible text without management data', async () => {
  const { call } = setup();
  const card = sample();
  const opensAt = Date.now() + 60_000;
  assert.equal((await call('/api/cards', 'POST', { card, group: true, showOnInvite: 'true' })).status, 400);
  assert.equal((await call('/api/cards', 'POST', { card, showOnInvite: true })).status, 400);
  for (const opts of [{}, { showOnInvite: false }, { showOnInvite: true }]) {
    const created = await call('/api/cards', 'POST', { card, group: true, opensAt, ...opts });
    assert.equal(created.status, 201);
    const { inviteId, organizerId, organizerToken } = await created.json();
    const path = '/api/cards/' + organizerId;
    const invite = '/api/cards/' + inviteId + '/invite';
    const admin = { Authorization: 'Bearer ' + organizerToken };
    const signature = { name: 'Ира', message: 'С днём рождения!' };
    assert.equal((await call(invite, 'POST', { ...signature, requestId: 'a'.repeat(32) })).status, 201);
    const reply = await call(invite);
    assert.equal(reply.headers.get('Cache-Control'), 'private, no-store');
    assert.deepEqual(await reply.json(), opts.showOnInvite === true ? {
      status: 'collecting', preview: { card: JSON.parse(JSON.stringify(card)), signatures: [signature] },
    } : { status: 'collecting' });
    assert.equal((await call(path)).status, 404);
    assert.equal((await call(path + '/finish', 'POST', undefined, admin)).status, 200);
    assert.deepEqual(await (await call(path)).json(), { locked: true, opensAt });
    assert.deepEqual(await (await call(invite)).json(), { status: 'published' });
  }
});

test('individual photo proofs are required, bound to bytes, short-lived, and race-safe', async () => {
  const { call, stored } = setup();
  const jpeg = (color: number) => 'data:image/jpeg;base64,' + Buffer.from(encode({
    width: 64, height: 64, data: new Uint8Array(64 * 64 * 4).fill(color),
  }, 85).data).toString('base64');
  const checkedPath = '/api/cards/photo-check';
  const check = (photo: unknown) => call(checkedPath, 'POST', { photo });
  const one = jpeg(240), two = jpeg(55);
  const make = (src: string) => {
    const card = sample();
    card.scene.elements.push({ type:'image', id:'proof-test', src, x:5,y:5,w:50,h:50 });
    return card;
  };
  assert.equal((await check(null)).status,400);
  assert.equal((await check('data:image/jpeg;base64,AAAA')).status,400);
  assert.equal((await call(checkedPath)).status,405);
  assert.equal((await call('/api/cards', 'POST', { card:make(one) })).status,400);
  const first = await Promise.all([check(one), check(two)]);
  assert.deepEqual(first.map((r) => r.status), [200,200]);
  const [{proof}, {proof:proof2}] = await Promise.all(first.map((r)=>r.json()));
  const create = (photo: string, photoProofs: unknown) => call('/api/cards','POST',{card:make(photo),photoProofs});
  assert.equal((await create(one, [proof])).status,201);
  assert.equal((await create(two, [proof2])).status,201);
  assert.equal((await create(two, [proof])).status,400);
  assert.equal((await create(one, [proof,proof2])).status,400);
  assert.equal((await create(one, ['invalid'])).status,400);
  const {createHash, createHmac} = await import('node:crypto');
  const expiry = String(Date.now() - 1000);
  const digest = createHash('sha256').update(one).digest('hex');
  const key = Buffer.from(stored.get('internal/photo-proof-v1')!, 'hex');
  const expired = expiry + '.' + createHmac('sha256', key).update('yw:checked-photo:v1:' + expiry + ':' + digest).digest('hex');
  assert.equal((await create(one, [expired])).status,400);
});
