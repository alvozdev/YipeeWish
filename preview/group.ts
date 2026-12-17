import { sceneSeconds } from '../src/lib/scene-duration';
import QRCode from 'qrcode';
import { CARD_ID, MAX_SIGNATURES, cardUrl, inviteUrl, type Signature, type SharedCard } from '../src/lib/shared-card';
import { findLinks } from '../src/lib/safety';
import { renderScene, loadAssets, type AssetMap } from '../src/engine/render';
import { ensureFonts } from '../src/engine/fonts';
import type { TextEl } from '../src/engine/types';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
const invite = params.get('invite') || '';
const organizer = params.get('organizer') || '';
sessionStorageSafe(() => {
  if (!CARD_ID.test(organizer)) return;
  const hash = new URLSearchParams(location.hash.slice(1)).get('key') || '';
  if (CARD_ID.test(hash)) sessionStorage.setItem('yw-group-key:' + organizer, hash);
});
const key = new URLSearchParams(location.hash.slice(1)).get('key') || sessionStorageSafe(() => sessionStorage.getItem('yw-group-key:' + organizer)) || '';
const say = (message: string) => {
  get('status').textContent = message;
};
const heading = (title: string, intro = '', accent = '') => {
  const h = get('title');
  h.textContent = title;
  if (accent) {
    const em = document.createElement('em');
    em.textContent = accent;
    h.append(document.createTextNode(' '), em, document.createTextNode('.'));
  }
  get('intro').textContent = intro;
};
let inFlight = false;
let pending: { name: string; message: string; requestId: string } | undefined;
const apiPath = (item: string, action: string) => '/api/cards/' + item + '/' + action;

function sessionStorageSafe<T>(f: () => T): T | undefined { try { return f(); } catch { return undefined; } }

async function api(action: string, method = 'GET', value?: unknown) {
  const asOrganizer = action !== 'invite';
  const h: Record<string, string> = {};
  if (asOrganizer) h.Authorization = 'Bearer ' + key;
  if (value != null) h['Content-Type'] = 'application/json';
  const response = await fetch(apiPath(asOrganizer ? organizer : invite, action), {
    method, headers: h, body: value != null ? JSON.stringify(value) : undefined,
  });
  if (response.status === 204) return {};
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'unavailable');
  return data;
}

function errorMessage(error: unknown) {
  const code = error instanceof Error ? error.message : '';
  const messages: Record<string,string> = {
    full: 'This group card has reached its message limit.',
    signature: 'Use a name and a message without web or email links.',
    empty: 'Wait for at least one message before finishing the card.',
    busy: 'Several people are changing the card. Please try again.',
    closed: 'This card is finished; it can no longer be signed or edited.',
    rate: 'Too many requests. Give it a minute and try again.',
    not_found: 'The link is incomplete, expired or has been disabled.',
  };
  return messages[code] ?? 'Could not complete that request. Please try again.';
}

type InvitePreview = { card: SharedCard; signatures: Signature[] };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const cardAssets: AssetMap = new Map();
let drawing: InvitePreview['card']['scene'] | undefined;
let previewRenderKey: string | undefined;
let animationFrame = 0;
let renderVersion = 0;

function drawArt(t = Infinity) {
  if (!drawing) return;
  const canvas = get<HTMLCanvasElement>('art-canvas');
  const ctx = canvas.getContext('2d');
  if (ctx) renderScene(ctx, drawing, { t, scale: canvas.width / drawing.w, assets: cardAssets, noEffect: !Number.isFinite(t) });
}

async function renderArt(card: SharedCard) {
  const scene = card.scene;
  const key = JSON.stringify(scene);
  if (key === previewRenderKey) return;
  previewRenderKey = key;
  const version = ++renderVersion;
  cancelAnimationFrame(animationFrame);
  const canvas = get<HTMLCanvasElement>('art-canvas');
  get('art').hidden = false;
  get('art-mat').dataset.loading = 'true';
  canvas.hidden = true;
  const cap = Math.min(1, 1400 / Math.max(scene.w, scene.h));
  canvas.width = Math.round(scene.w * cap);
  canvas.height = Math.round(scene.h * cap);
  // Constrain the taller cards by height without ever cropping a scene.
  canvas.style.setProperty('--canvas-limit', `clamp(8rem, ${(56 * scene.w / scene.h).toFixed(2)}dvh, 37rem)`);
  const texts = scene.elements.filter((el): el is TextEl => el.type === 'text');
  const words = texts.map((el) => el.text).filter(Boolean).join('. ');
  canvas.setAttribute('aria-label', words ? 'Full card preview: ' + words : 'Full card preview');
  await Promise.all([loadAssets(scene, cardAssets), ensureFonts(texts.map((el) => el.font), words.slice(0, 120) || 'Aa')]);
  if (version !== renderVersion) return;
  drawing = scene;
  drawArt();
  get('art-mat').dataset.loading = 'false';
  canvas.hidden = false;
  get('replay-art').hidden = reducedMotion.matches;
}

function renderGuest(data: { status: string; preview?: InvitePreview }) {
  const isOpen = data.status === 'collecting';
  get('sign').hidden = !isOpen;
  get('eyebrow').hidden = !isOpen;
  if (!isOpen) {
    cancelAnimationFrame(animationFrame);
    heading('Signing is closed', 'The organizer has finished this card.');
    return;
  }
  const preview = data.preview;
  get('eyebrow').textContent = preview?.card.from ? `Invited by ${preview.card.from}` : 'An invitation to sign';
  heading('One card.', 'See the whole card and what others have written. Add a wish if you’d like.', 'Many wishes');
  get('sign').classList.toggle('no-art', !preview);
  get('art').hidden = !preview;
  get('guest-wishes').hidden = !preview;
  get('sign-disclosure').textContent = preview
    ? 'People with the invitation and the recipient can read your name and wish. Leave out links and personal details.'
    : 'Your name and message appear on the finished card. Please do not include links or personal details.';
  if (!preview) {
    get('intro').textContent = 'This invitation doesn’t include a card preview. You can still leave a wish for the recipient.';
    return;
  }
  const signatures = preview.signatures;
  get('wish-count').textContent = signatures.length === 1 ? '1 note' : `${signatures.length} notes`;
  get('wish-empty').hidden = signatures.length > 0;
  const list = get('guest-notes');
  const frag = document.createDocumentFragment();
  for (const [i, wish] of signatures.entries()) {
    const li = document.createElement('li');
    li.className = 'wish';
    li.style.setProperty('--note-delay', Math.min(i, 4) * 55 + 'ms');
    const body = document.createElement('p');
    body.className = 'wish-text';
    body.dir = 'auto';
    body.textContent = wish.message;
    const name = document.createElement('p');
    name.className = 'wish-author';
    name.dir = 'auto';
    name.textContent = wish.name;
    li.append(body, name);
    frag.append(li);
  }
  list.replaceChildren(frag);
  void renderArt(preview.card).catch(() => {
    get('art-mat').dataset.loading = 'false';
    get('art-caption').textContent = 'The preview could not load. Try refreshing the page.';
  });
}

get('replay-art').addEventListener('click', () => {
  if (!drawing || reducedMotion.matches) return;
  cancelAnimationFrame(animationFrame);
  const time = performance.now();
  const duration = sceneSeconds(drawing.duration);
  const tick = (now: number) => {
    const elapsed = (now - time) / 1000;
    if (reducedMotion.matches) { drawArt(); return; }
    if (elapsed >= duration) { drawArt(duration); return; }
    drawArt(elapsed);
    animationFrame = requestAnimationFrame(tick);
  };
  animationFrame = requestAnimationFrame(tick);
});
reducedMotion.addEventListener('change', () => {
  get('replay-art').hidden = reducedMotion.matches;
  if (reducedMotion.matches) { cancelAnimationFrame(animationFrame); drawArt(); }
});

async function renderOrganizer(data: { status: string; recipientId?: string; inviteId?: string; notes?: (Signature & { id: string })[]; opensAt?: number; showOnInvite?: boolean }) {
  get('manage').hidden = false;
  const finished = data.status === 'published' && data.recipientId && CARD_ID.test(data.recipientId);
  get('collecting').hidden = !!finished;
  get('finished').hidden = !finished;
  if (finished && data.recipientId) {
    const url = cardUrl(data.recipientId, location.origin);
    const link = get<HTMLInputElement>('recipient-link');
    link.value = url;
    get<HTMLAnchorElement>('open').href = url;
    const qr = get<HTMLImageElement>('qr');
    const download = get<HTMLAnchorElement>('download');
    try {
      qr.src = await QRCode.toDataURL(url, { margin: 4, width: 512, errorCorrectionLevel: 'M' });
      download.href = qr.src;
      qr.hidden = download.hidden = false;
    } catch { qr.hidden = download.hidden = true; }
    say(data.opensAt && data.opensAt > Date.now() ? 'The card opens on ' + new Date(data.opensAt).toLocaleString() + '.' : '');
  } else {
    if (!data.inviteId || !CARD_ID.test(data.inviteId)) throw new Error('unavailable');
    get<HTMLInputElement>('invite-link').value = inviteUrl(data.inviteId, location.origin);
    get('invite-disclosure').textContent = data.showOnInvite
      ? 'Anyone with the signing link can see the card, read existing wishes and add their own. Keep this organizer page private.'
      : 'Anyone with the signing link can add a wish. Keep this organizer page private.';
    const list = get('notes');
    list.replaceChildren();
    for (const note of data.notes ?? []) {
      const li = document.createElement('li');
      const author = document.createElement('b');
      author.textContent = note.name;
      const message = document.createElement('p');
      message.textContent = note.message;
      const remove = document.createElement('button');
      remove.textContent = 'Remove message';
      remove.className = 'secondary';
      remove.type = 'button';
      remove.addEventListener('click', () => { if (confirm('Remove this message?')) void mutate(() => api('remove', 'POST', { id: note.id })); });
      li.append(author, message, remove);
      list.append(li);
    }
    get('count').textContent = (data.notes?.length ?? 0) + ' / ' + MAX_SIGNATURES + ' messages';
    get<HTMLButtonElement>('finish').disabled = !data.notes?.length;
    say(!data.notes?.length ? 'Waiting for the first signature.' : '');
  }
}

async function load() {
  get('retry').hidden = true;
  try {
    if (CARD_ID.test(invite) && !organizer) {
      const data = await api('invite');
      renderGuest(data);
      say('');
      return;
    }
    if (CARD_ID.test(organizer) && CARD_ID.test(key) && !invite) {
      const data = await api('organize');
      heading('Organize the group card', 'Keep this management link private.');
      await renderOrganizer(data);
      return;
    }
    heading('Group card unavailable');
    say('Check that you copied the whole link.');
  } catch (error) {
    heading('Could not open the group card');
    say(errorMessage(error));
    get('retry').hidden = false;
  }
}

async function mutate(fn: () => Promise<unknown>, reload = true) {
  if (inFlight) return;
  inFlight = true;
  say('Working…');
  const panel = get('manage');
  panel.inert = true;
  try { await fn(); if (reload) await load(); }
  catch (error) { say(errorMessage(error)); }
  finally { inFlight = false; panel.inert = false; }
}

get('sign-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (inFlight) return;
  const name = get<HTMLInputElement>('name').value.trim(), message = get<HTMLTextAreaElement>('message').value.trim();
  if (!name || !message || findLinks(name).length || findLinks(message).length) {
    get('sign-status').textContent = errorMessage(new Error('signature')); return;
  }
  if (!pending || pending.name !== name || pending.message !== message) {
    const requestId = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');
    pending = { name, message, requestId };
  }
  const panel = get('sign');
  get('sign-status').textContent = '';
  panel.inert = true;
  try {
    await mutate(async () => {
      await api('invite', 'POST', pending);
      get('join').hidden = true;
      get('sent-guest').hidden = false;
      get('sent-guest').textContent = 'Your wish was added. The organizer will send the finished card.';
      say('');
      try { renderGuest(await api('invite')); } catch { /* the confirmed post stays confirmed */ }
      if (panel.hidden) say('Your wish was added before signing closed.');
    }, false);
  } finally {
    panel.inert = false;
    if (!get('join').hidden) {
      get('sign-status').textContent = get('status').textContent;
      say('');
    }
  }
});
get('refresh').addEventListener('click', () => void mutate(async () => {}));
get('retry').addEventListener('click', () => void load());
get('finish').addEventListener('click', () => {
  if (confirm('Finish this card? No one will be able to add more messages.')) void mutate(() => api('finish', 'POST'));
});
get('revoke').addEventListener('click', () => {
  if (confirm('Permanently disable the group card and both links?')) void mutate(async () => {
    await api('organize', 'DELETE');
    sessionStorageSafe(() => sessionStorage.removeItem('yw-group-key:' + organizer));
    history.replaceState(null, '', location.pathname);
    get('manage').hidden = true;
    heading('Group card disabled');
    say('The signing link, recipient link and QR no longer work.');
  }, false);
});
document.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const field = get<HTMLInputElement>(b.dataset.copy!);
  try { await navigator.clipboard.writeText(field.value); say('Link copied.'); }
  catch { field.focus(); field.select(); say('Copy the selected link.'); }
}));
void load();
