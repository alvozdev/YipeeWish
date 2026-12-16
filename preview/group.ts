import QRCode from 'qrcode';
import { CARD_ID, MAX_SIGNATURES, cardUrl, inviteUrl, type Signature } from '../src/lib/shared-card';
import { findLinks } from '../src/lib/safety';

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
const heading = (title: string, intro = '') => {
  get('title').textContent = title;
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

async function renderOrganizer(data: { status: string; recipientId?: string; inviteId?: string; notes?: (Signature & { id: string })[]; opensAt?: number }) {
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
      if (data.status === 'published') {
        get('sign').hidden = true;
        heading('Signing is closed', 'The organizer has finished this card.');
      } else {
        heading('Sign the group card', 'Add a wish. The organizer will send the finished card.');
        get('sign').hidden = false;
      }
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
    say(errorMessage(new Error('signature'))); return;
  }
  if (!pending || pending.name !== name || pending.message !== message) {
    const requestId = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');
    pending = { name, message, requestId };
  }
  const panel = get('sign');
  panel.inert = true;
  try {
    await mutate(async () => {
      await api('invite', 'POST', pending);
      panel.hidden = true;
      heading('Your message was added', 'The organizer will send the finished card.');
      say('Thanks for signing!');
    }, false);
  } finally { panel.inert = false; }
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
