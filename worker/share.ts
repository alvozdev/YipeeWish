import { MAX_SCENE_SECONDS } from '../src/lib/scene-duration';
import { decode } from 'jpeg-js';
import jsQR from 'jsqr';
import { isDeliveryKind } from '../src/lib/delivery-kinds';
import { findLinks } from '../src/lib/safety';
import { BUNDLED_ART, CARD_ID, CARD_LIFE, MAX_CARD_BYTES, MAX_PHOTOS, MAX_PHOTO_SIDE, MAX_SIGNATURES, MAX_SIGNATURE_NAME, MAX_SIGNATURE_MESSAGE, type SharedCard, type Signature } from '../src/lib/shared-card';

interface ObjectData { etag?: string; text(): Promise<string> }
interface Env {
  SHARE_CARDS?: {
    get(key: string): Promise<ObjectData | null>;
    put(key: string, value: string, options?: { onlyIf: { etagMatches?: string; etagDoesNotMatch?: string } }): Promise<unknown>;
    delete(key: string): Promise<void>;
  };
  SHARE_WRITE_LIMIT?: { limit(input: { key: string }): Promise<{ success: boolean }> };
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const rules = {
  id: /^[a-z0-9_-]{1,64}$/i,
  color: /^(?:#[0-9a-f]{3,8}|rgba?\([0-9., %]+\)|hsla?\([0-9., %]+\)|transparent|white|black)$/i,
  jpeg: /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/,
};
const one = (v: unknown, list: string) => typeof v === 'string' && list.split(' ').includes(v);
const num = (v: unknown, max = 100_000) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max;
const color = (v: unknown) => typeof v === 'string' && v.length < 70 && rules.color.test(v);
const hex = (v: unknown) => typeof v === 'string' && /^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(v);
const id = (v: unknown) => typeof v === 'string' && rules.id.test(v);
const plain = (v: unknown, limit: number) => typeof v === 'string' && v.length <= limit && !findLinks(v).length;
const opts = (v: unknown, check: (x: any) => boolean) => v == null || check(v);
const obj = (v: unknown) => v !== null && typeof v === 'object' && !Array.isArray(v);
const fill = (f: any) => obj(f) && (f.type === 'solid' ? color(f.color) :
  (f.type === 'linear' ? num(f.angle) : f.type === 'radial' && num(f.cx) && num(f.cy)) &&
  Array.isArray(f.stops) && f.stops.length >= 2 && f.stops.length <= 12 &&
  f.stops.every((s: unknown) => Array.isArray(s) && s.length === 2 && num(s[0], 1) && s[0] >= 0 && color(s[1])));
const effect = (v: unknown) => one(v, 'none confetti snow hearts sparkles balloons petals fireworks bubbles lanterns bokeh glitter streamers aurora shine');
const validEffectPlane = (a: Record<string, any>) =>
  a.plane === 'after' ? id(a.after) : (a.plane === undefined || a.plane === 'behind' || a.plane === 'front') && a.after === undefined;

// Reject pathological dimensions before decompressing and scan in the Worker too.
// Client scans the original before downsampling; only normalized JPEGs reach storage.
function validPhoto(src: string): boolean {
  if (src.length > 420_000) return false;
  const m = rules.jpeg.exec(src);
  if (!m) return false;
  const bytes = Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0));
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  let found = false;
  for (let i = 2; i + 8 < bytes.length;) {
    if (bytes[i++] !== 0xff) return false;
    while (bytes[i] === 0xff) i++;
    const marker = bytes[i++];
    const length = (bytes[i] << 8) | bytes[i + 1];
    if (length < 2 || i + length > bytes.length) return false;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      const h = (bytes[i + 3] << 8) | bytes[i + 4], w = (bytes[i + 5] << 8) | bytes[i + 6];
      if (marker !== 0xc0 || found || !w || !h || w > MAX_PHOTO_SIDE || h > MAX_PHOTO_SIDE) return false;
      found = true;
    }
    if (marker === 0xda) break;
    i += length;
  }
  if (!found) return false;
  const img = decode(bytes, { useTArray: true, maxResolutionInMP: 1, maxMemoryUsageInMB: 16, tolerantDecoding: false });
  return !jsQR(new Uint8ClampedArray(img.data), img.width, img.height, { inversionAttempts: 'attemptBoth' });
}

export function validCard(c: any, collectPhoto?: (photo: string) => boolean): c is SharedCard {
  if (!obj(c) || c.version !== 1 || !id(c.occasion) || !id(c.palette) || !plain(c.from, 40)) return false;
  const d = c.delivery;
  if (!obj(d) || !isDeliveryKind(d.kind) || !hex(d.color) || !hex(d.accent)
    || !one(d.liner, 'dots stripes confetti hearts stars plain') || !plain(d.seal, 4) || [...d.seal].length > 2) return false;
  const s = c.scene;
  if (!obj(s) || s.v !== 1 || ![s.w, s.h].every((v) => Number.isInteger(v) && v >= 300 && v <= 2500)
    || !fill(s.bg) || !opts(s.music, id) || !opts(s.duration, (v) => num(v, MAX_SCENE_SECONDS) && v > 0)
    || !opts(s.camera, (v) => one(v, 'none push parallax orbit')) || !opts(s.effect, effect)
    || !opts(s.effects, (v) => Array.isArray(v) && v.length <= 12 && v.every((a) => obj(a) && effect(a.kind) && validEffectPlane(a) && opts(a.amount, (x) => num(x, 5)) && opts(a.speed, (x) => num(x, 5)) && opts(a.color, color)))
    || !opts(s.pattern, (p) => obj(p) && one(p.kind, 'none dots confetti hearts stars stripes sprinkles bokeh petals grid waves lanterns snowflakes')
      && color(p.color) && opts(p.color2, color) && num(p.opacity, 1) && opts(p.scale, (x) => num(x, 10) && x >= 0.1) && opts(p.seed, (x) => num(x, 0xffffffff)))
    || !opts(s.frame, (f) => obj(f) && one(f.kind, 'none inset double dashed scallop corners arch') && color(f.color) && num(f.width, 200) && opts(f.inset, (x) => num(x, 200)))
    || !Array.isArray(s.elements) || s.elements.length > 96) return false;
  const photos = new Set<string>();
  for (const e of s.elements) {
    if (!obj(e) || !id(e.id) || ![e.x, e.y, e.w, e.h].every((v) => num(v))
      || ![e.rot, e.opacity, e.z].every((v) => opts(v, (x) => num(x, 1_000)))
      || !opts(e.anim, (a) => obj(a) && opts(a.in, (v) => one(v, 'none fade pop rise drop zoom spin type blur slide flip tilt bounce unfold rise3d swing letters wave scatter'))
        && opts(a.loop, (v) => one(v, 'none float pulse wiggle swing spin shimmer breathe hover3d glint')) && [a.delay, a.dur].every((v) => opts(v, (x) => num(x, 30))))) return false;
    const stroke = (v: any) => obj(v) && color(v.color) && num(v.width, 500);
    if (e.type === 'text') {
      // Text is canvas-only. PNG/PDF and all existing editor link rules stay in force.
      if (!plain(e.text, 4000) || !id(e.font) || !num(e.size, 8_000) || !color(e.color)
        || !opts(e.align, (v) => one(v, 'left center right')) || ![e.weight, e.lineHeight, e.letterSpacing].every((v) => opts(v, (x) => num(x, 1_000)))
        || !opts(e.stroke, stroke) || !opts(e.shadow, (v) => obj(v) && color(v.color) && [v.blur, v.x, v.y].every((x) => num(x, 500)))) return false;
    } else if (e.type === 'shape') {
      if (!one(e.shape, 'rect circle heart star blob arch ribbon burst line') || !fill(e.fill) || !opts(e.stroke, stroke)
        || !opts(e.radius, (v) => num(v, 2000)) || !opts(e.seed, (v) => num(v, 0xffffffff))) return false;
    } else if (e.type === 'image' || e.type === 'sticker') {
      if (typeof e.src !== 'string') return false;
      if (!BUNDLED_ART.test(e.src)) {
        if (e.type !== 'image') return false;
        photos.add(e.src);
      }
      if (!opts(e.mask, (v) => one(v, 'none rounded circle heart arch polaroid star')) || !opts(e.border, stroke)
        || ![e.fx, e.fy, e.zoom].every((v) => opts(v, (x) => num(x, 30)))) return false;
    } else return false;
  }
  return photos.size <= MAX_PHOTOS && [...photos].every(collectPhoto ?? validPhoto);
}

const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
};
const json = (data: unknown, status = 200) => Response.json(data, { status, headers });
const random = () => [...crypto.getRandomValues(new Uint8Array(16))].map((v) => v.toString(16).padStart(2, '0')).join('');
const hash = async (v: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const ERR = (code: string, status: number) => json({ error: code }, status);

const PHOTO_TTL_MS = 10 * 60_000;
const PHOTO_KEY_PATH = 'internal/photo-proof-v1';
const PROOF = /^(\d{13})\.([a-f0-9]{64})$/;
const utf8 = new TextEncoder();
const bytesFromHex = (hex: string) => Uint8Array.from(hex.match(/../g)!, (byte) => parseInt(byte, 16));
const hexFromBytes = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const proofPayload = async (photo: string, expires: string) => utf8.encode('yw:checked-photo:v1:' + expires + ':' + await hash(photo));

async function getPhotoKey(bucket: Bucket, create: boolean) {
  const object = await bucket.get(PHOTO_KEY_PATH);
  let hex = await object?.text();
  if (!hex && create) {
    const proposed = hexFromBytes(crypto.getRandomValues(new Uint8Array(32)));
    const wrote = await bucket.put(PHOTO_KEY_PATH, proposed, { onlyIf: { etagDoesNotMatch: '*' } });
    hex = wrote ? proposed : await (await bucket.get(PHOTO_KEY_PATH))?.text();
  }
  if (!hex || !/^[a-f0-9]{64}$/.test(hex)) return null;
  return crypto.subtle.importKey('raw', bytesFromHex(hex), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign','verify']);
}

async function checkPhoto(request: Request, bucket: Bucket) {
  const body = await readJson(request, 420_050).catch(() => null);
  const photo = body?.photo;
  try { if (typeof photo !== 'string' || !validPhoto(photo)) return ERR('photo', 400); }
  catch { return ERR('photo', 400); }
  const key = await getPhotoKey(bucket, true);
  if (!key) return ERR('unavailable', 503);
  const expiry = String(Date.now() + PHOTO_TTL_MS);
  const digest = await crypto.subtle.sign('HMAC', key, await proofPayload(photo, expiry));
  return json({ proof: expiry + '.' + hexFromBytes(new Uint8Array(digest)) });
}

async function verifyPhotoProofs(bucket: Bucket, photos: string[], proofs: unknown) {
  if (!photos.length) return proofs == null || (Array.isArray(proofs) && !proofs.length);
  if (!Array.isArray(proofs) || proofs.length !== photos.length) return false;
  const key = await getPhotoKey(bucket, false);
  if (!key) return false;
  const now = Date.now();
  return (await Promise.all(photos.map(async (photo, index) => {
    const proof = proofs[index];
    const parts = typeof proof === 'string' && PROOF.exec(proof);
    if (!parts || Number(parts[1]) <= now || Number(parts[1]) > now + PHOTO_TTL_MS) return false;
    return crypto.subtle.verify('HMAC', key, bytesFromHex(parts[2]), await proofPayload(photo, parts[1]));
  }))).every(Boolean);
}

async function readJson(request: Request, limit: number) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? '')) throw new Error('invalid');
  if (Number(request.headers.get('Content-Length')) > limit) throw new Error('size');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('invalid');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '', bytes = 0;
  try {
    for (;;) {
      const r = await reader.read();
      if (r.done) break;
      bytes += r.value.byteLength;
      if (bytes > limit) { await reader.cancel(); throw new Error('size'); }
      text += decoder.decode(r.value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

interface Group {
  inviteId: string;
  showOnInvite?: true;
  status: 'collecting' | 'published' | 'revoked';
  notes: (Signature & { requestId: string; id: string })[];
  removed?: string[];
}
interface Stored { card?: SharedCard; deleteHash: string; expiresAt: number; opensAt?: number; group?: Group }
type Bucket = NonNullable<Env['SHARE_CARDS']>;
const visibleNotes = (group?: Group) => group?.notes.map(({ name, message }) => ({ name, message }));
const validId = (value: unknown): value is string => typeof value === 'string' && CARD_ID.test(value);

function signaturePart(value: unknown, limit: number) {
  if (typeof value !== 'string') return null;
  const text = value.normalize('NFC').trim();
  return text && plain(text, limit) && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text) ? text : null;
}

async function groupRequest(request: Request, bucket: Bucket, routeId: string, action?: string) {
  const method = request.method;
  const isInvite = action === 'invite';
  if (isInvite ? !['GET', 'POST'].includes(method) :
    action ? method !== 'POST' : !['GET', 'DELETE'].includes(method)) return ERR('method', 405);

  let cardId = routeId;
  let tokenHash: string | undefined;
  if (isInvite) {
    const pointer = await bucket.get('invites/' + routeId);
    if (!pointer) return ERR('not_found', 404);
    cardId = await pointer.text();
    if (!validId(cardId)) return ERR('not_found', 404);
  } else {
    const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
    if (!validId(token)) return ERR('not_found', 404);
    tokenHash = await hash(token);
  }

  let signature: Signature | undefined, requestId: string | undefined;
  let signatureId: string | undefined;
  if (isInvite && method === 'POST') {
    const body = await readJson(request, 4096).catch(() => null);
    const name = signaturePart(body?.name, MAX_SIGNATURE_NAME);
    const message = signaturePart(body?.message, MAX_SIGNATURE_MESSAGE);
    if (!name || !message || !validId(body?.requestId)) return ERR('signature', 400);
    signature = { name, message };
    requestId = body.requestId;
  } else if (action === 'remove') {
    const body = await readJson(request, 256).catch(() => null);
    if (!validId(body?.id)) return ERR('signature', 400);
    signatureId = body.id;
  }

  const key = 'cards/' + cardId;
  for (let attempt = 0; attempt < 5; attempt++) {
    const object = await bucket.get(key);
    if (!object) return ERR('not_found', 404);
    const saved = JSON.parse(await object.text()) as Stored;
    const group = saved.group;
    if (!group || saved.expiresAt <= Date.now() || (isInvite ? group.inviteId !== routeId : saved.deleteHash !== tokenHash))
      return ERR('not_found', 404);
    if (group.status === 'revoked') {
      if (!isInvite && method === 'DELETE') {
        await bucket.delete('invites/' + group.inviteId);
        await bucket.delete(key + '/scene');
        await bucket.delete(key);
        return new Response(null, { status: 204, headers });
      }
      return ERR('not_found', 404);
    }

    if (method === 'GET') {
      if (isInvite) {
        if (group.status !== 'collecting' || group.showOnInvite !== true) return json({ status: group.status });
        const scene = await bucket.get(key + '/scene');
        if (!scene) return ERR('not_found', 404);
        return json({ status: 'collecting', preview: { card: JSON.parse(await scene.text()), signatures: visibleNotes(group) } });
      }
      return json({
        status: group.status, inviteId: group.inviteId, showOnInvite: group.showOnInvite === true,
        notes: group.notes.map(({ name, message, id }) => ({ name, message, id })),
        opensAt: saved.opensAt, expiresAt: saved.expiresAt,
        ...(group.status === 'published' ? { recipientId: cardId } : {}),
      });
    }

    if (isInvite && requestId && (group.notes.some((note) => note.requestId === requestId) || group.removed?.includes(requestId)))
      return json({ signed: true });
    if (action === 'finish' && group.status === 'published') return json({ recipientId: cardId });
    if (method === 'DELETE') group.status = 'revoked';
    else {
      if (group.status !== 'collecting') return ERR('closed', 409);
      if (isInvite && signature && requestId) {
        if (group.notes.length >= MAX_SIGNATURES || group.notes.length + (group.removed?.length ?? 0) >= MAX_SIGNATURES * 4) return ERR('full', 409);
        group.notes.push({ ...signature, requestId, id: random() });
      } else if (action === 'finish') {
        if (!group.notes.length) return ERR('empty', 409);
        group.status = 'published';
      } else if (action === 'remove') {
        const note = group.notes.find((entry) => entry.id === signatureId);
        if (note) {
          (group.removed ??= []).push(note.requestId);
          group.notes = group.notes.filter((entry) => entry.id !== signatureId);
        }
      }
    }
    if (!object.etag) return ERR('unavailable', 503);
    const wrote = await bucket.put(key, JSON.stringify(saved), { onlyIf: { etagMatches: object.etag } });
    if (!wrote) continue;
    if (method === 'DELETE') {
      await bucket.delete('invites/' + group.inviteId);
      await bucket.delete(key + '/scene');
      await bucket.delete(key);
      return new Response(null, { status: 204, headers });
    }
    if (isInvite) return json({ signed: true }, 201);
    if (action === 'finish') return json({ recipientId: cardId });
    return json({ removed: true });
  }
  return ERR('busy', 409);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/cards')) return env.ASSETS.fetch(request);
    const photoCheck = url.pathname === '/api/cards/photo-check';
    const route = /^\/api\/cards(?:\/([0-9a-f]{32})(?:\/(report|invite|organize|finish|remove))?)?$/.exec(url.pathname);
    if (!route && !photoCheck) return ERR('not_found', 404);
    const [, cardId, action] = route ?? [];
    const method = request.method;
    const groupAction = action && action !== 'report';
    if (!groupAction && !((!cardId && method === 'POST') || (cardId && (action ? method === 'POST' : ['GET', 'DELETE'].includes(method))))) return ERR('method', 405);
    if (!env.SHARE_CARDS) return ERR('unavailable', 503);
    const bucket = env.SHARE_CARDS;
    try {
      if (method !== 'GET') {
        if (request.headers.get('Origin') !== url.origin) return ERR('origin', 403);
        if (!env.SHARE_WRITE_LIMIT) return ERR('unavailable', 503);
        if (!(await env.SHARE_WRITE_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' })).success) return ERR('rate', 429);
      }
      if (photoCheck) return await checkPhoto(request, bucket);
      if (groupAction) return await groupRequest(request, bucket, cardId, action === 'organize' ? undefined : action);
      if (!cardId) {
        let body: any;
        try { body = await readJson(request, MAX_CARD_BYTES); } catch (e) { return (e as Error).message === 'size' ? ERR('size', 413) : ERR('invalid', 400); }
        const photos: string[] = [];
        try {
          if (!validCard(body?.card, (photo) => {
            if (photo.length > 420_000 || !rules.jpeg.test(photo)) return false;
            photos.push(photo);
            return true;
          })) return ERR('invalid', 400);
        } catch { return ERR('invalid', 400); }
        if (!(await verifyPhotoProofs(bucket, photos, body.photoProofs))) return ERR('photo_proof', 400);
        const now = Date.now(), opensAt = body.opensAt;
        if (opensAt != null && (!Number.isSafeInteger(opensAt) || opensAt < now - 86_400_000 || opensAt > now + CARD_LIFE - 86_400_000)) return ERR('date', 400);
        const id = random(), deleteToken = random(), expiresAt = now + CARD_LIFE;
        if (body.group != null && typeof body.group !== 'boolean') return ERR('invalid', 400);
        if (body.showOnInvite != null && typeof body.showOnInvite !== 'boolean') return ERR('invalid', 400);
        if (body.showOnInvite === true && body.group !== true) return ERR('invalid', 400);
        const group: Group | undefined = body.group ? {
          inviteId: random(), status: 'collecting', notes: [],
          ...(body.showOnInvite === true ? { showOnInvite: true } : {}),
        } : undefined;
        const key = 'cards/' + id;
        const deleteHash = await hash(deleteToken);
        if (group) {
          // Keep the immutable scene (and photos) separate. Signing and locking
          // never download or overwrite a potentially large photo payload.
          await bucket.put(key + '/scene', JSON.stringify(body.card));
          try {
            await bucket.put(key, JSON.stringify({ deleteHash, expiresAt, opensAt, group } satisfies Stored));
            await bucket.put('invites/' + group.inviteId, id);
          } catch (error) {
            await bucket.delete(key + '/scene');
            await bucket.delete(key);
            throw error;
          }
          return json({ organizerId: id, inviteId: group.inviteId, organizerToken: deleteToken, expiresAt }, 201);
        }
        await bucket.put(key, JSON.stringify({ card: body.card, deleteHash, expiresAt, opensAt } satisfies Stored));
        return json({ id, deleteToken, expiresAt }, 201);
      }
      const key = 'cards/' + cardId;
      const data = await bucket.get(key);
      if (!data) return ERR('not_found', 404);
      const saved = JSON.parse(await data.text()) as Stored;
      if (saved.expiresAt <= Date.now() || (saved.group && (saved.group.status !== 'published' || method === 'DELETE'))) return ERR('not_found', 404);
      if (method === 'DELETE') {
        const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
        if (!CARD_ID.test(token) || saved.deleteHash !== await hash(token)) return ERR('not_found', 404);
        await bucket.delete(key);
        return new Response(null, { status: 204, headers });
      }
      if (action === 'report') {
        const { reason } = await readJson(request, 512).catch(() => ({}));
        if (!one(reason, 'scam harassment sexual violence copyright other')) return ERR('invalid', 400);
        await bucket.put('reports/' + cardId + '/' + random(), JSON.stringify({ cardId, reason, createdAt: Date.now() }));
        return new Response(null, { status: 204, headers });
      }
      if (saved.opensAt && saved.opensAt > Date.now()) return json({ locked: true, opensAt: saved.opensAt });
      if (saved.group) {
        const scene = await bucket.get(key + '/scene');
        return scene ? json({ card: JSON.parse(await scene.text()), expiresAt: saved.expiresAt, signatures: visibleNotes(saved.group) }) : ERR('not_found', 404);
      }
      return json({ card: saved.card, expiresAt: saved.expiresAt });
    } catch {
      return ERR('unavailable', 503);
    }
  },
};
