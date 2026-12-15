/**
 * Content safety guards that run in the visitor's browser.
 *
 * Owner decision (2026-12-15): a card carries no web links of any kind, not even
 * as plain text, and no QR codes other than our own. Links in shared content are
 * the main route for phishing, and one phishing campaign can get the whole
 * site domain flagged by Safe Browsing and blocked in messengers.
 *
 * These checks are a first line only. The share endpoint repeats the link check
 * on the server, and reports plus moderation cover what slips through.
 */
import jsQR from 'jsqr';

/** Top-level domains that almost never end a normal word, so a bare "name.tld" counts as a link. */
const STRONG_TLDS = [
  'com', 'net', 'org', 'info', 'biz', 'io', 'ai', 'app', 'dev', 'xyz', 'top', 'site', 'online', 'shop',
  'club', 'link', 'click', 'lol', 'pw', 'ws', 'cc', 'ly', 'gl', 'gd', 'tk', 'ml', 'ga', 'cf', 'gq',
  'ru', 'su', 'cn', 'uk', 'de', 'fr', 'es', 'pl', 'nl', 'br', 'jp', 'kr', 'vn', 'id', 'tr', 'ua', 'kz', 'by',
  'eu', 'gov', 'edu', 'icu', 'buzz', 'cyou', 'monster', 'sbs', 'cfd', 'bid', 'loan', 'website', 'tech', 'host',
  'cam', 'vip', 'wiki', 'mobi', 'tv', 'fm', 'gg', 'tw', 'hk', 'sg', 'au', 'ca', 'mx', 'ar', 'cl', 'za',
  'xn--p1ai', 'рф', 'рус', 'онлайн', 'сайт', 'орг', 'ком', 'бел', 'қаз', '中国', '中國', '公司', '网络', '在线', '网址',
  'みんな', 'コム', '한국', 'ไทย', 'भारत', 'موقع', 'شبكة',
];
/** Short TLDs that are also common words or abbreviations; they count only with a path ("t.me/abc"). */
const WEAK_TLDS = [
  'me', 'in', 'to', 'it', 'is', 'at', 'be', 'so', 'no', 'us', 'my', 'co', 'do', 'am', 'im', 'la', 'ch', 'se',
  'today', 'news', 'world', 'work', 'one', 'fun', 'live', 'win', 'page', 'store', 'space', 'email', 'name', 'pro',
  'press', 'rest', 'quest', 'love', 'party', 'life', 'family', 'gift', 'gifts', 'cards', 'video', 'pics', 'photo',
];

const tldAlt = (l: string[]) => l.join('|');
// Obfuscated dots people use to sneak links past filters: "[.]", "(.)", " dot ", full-width and ideographic dots.
const DOT = String.raw`(?:\.|\[\.\]|\(\.\)|\s*\[dot\]\s*|\s*\(dot\)\s*|｡|。|．)`;
const LABEL = String.raw`[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?`;
// Word edges that also work for non-Latin scripts (\b only knows ASCII).
const B = String.raw`(?<![\p{L}\p{N}_.@-])`;
const E = String.raw`(?![\p{L}\p{N}_-])`;

const LINK_RE = new RegExp(
  [
    // Anything with a scheme, including defanged "hxxp".
    String.raw`${B}(?:h[tx]{2}ps?|ftp|file|data|javascript|tg|whatsapp|mailto|intent)\s*:\s*\/*\S+`,
    // www.anything
    String.raw`${B}www${DOT}\S+`,
    // e-mail addresses
    String.raw`[\p{L}\p{N}._%+-]+\s*@\s*${LABEL}(?:${DOT}${LABEL})*${DOT}[\p{L}]{2,24}${E}`,
    // bare domain with a strong TLD, optional path
    String.raw`${B}${LABEL}(?:${DOT}${LABEL})*${DOT}(?:${tldAlt(STRONG_TLDS)})${E}(?:[:/?#]\S*)?`,
    // bare domain with a weak TLD, only when a path follows
    String.raw`${B}${LABEL}(?:${DOT}${LABEL})*${DOT}(?:${tldAlt(WEAK_TLDS)})\/\S*`,
    // IP addresses
    String.raw`${B}\d{1,3}(?:\.\d{1,3}){3}${E}(?:[:/]\S*)?`,
  ].join('|'),
  'giu',
);

/** Every link-like piece of text, in order. Empty when the text is clean. */
export function findLinks(text: string): string[] {
  if (!text) return [];
  return Array.from(text.normalize('NFKC').matchAll(LINK_RE), (m) => m[0]);
}

/** Text with every link removed and the spacing tidied up. */
export function stripLinks(text: string): { text: string; removed: string[] } {
  const norm = (text ?? '').normalize('NFKC');
  const removed = findLinks(norm);
  if (!removed.length) return { text, removed };
  const out = norm
    .replace(LINK_RE, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([,.!?;:])/g, '$1')
    .replace(/^[ \t]+|[ \t]+$/gm, '')
    .trim();
  return { text: out, removed };
}

type Source = HTMLImageElement | HTMLCanvasElement | ImageBitmap;

function sizeOf(src: Source) {
  return 'naturalWidth' in src ? { w: src.naturalWidth, h: src.naturalHeight } : { w: src.width, h: src.height };
}

function pixels(src: Source, sx: number, sy: number, sw: number, sh: number, max: number) {
  const k = Math.min(1, max / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(src as CanvasImageSource, sx, sy, sw, sh, 0, 0, w, h);
  return g.getImageData(0, 0, w, h);
}

/**
 * True when the image holds a QR code anywhere. Uses the browser's own
 * BarcodeDetector when it has one, then jsQR on the whole image and on
 * overlapping tiles so a small code in a large photo is still found.
 */
export async function hasQRCode(src: Source): Promise<boolean> {
  const BD = (globalThis as any).BarcodeDetector;
  if (BD) {
    try {
      const det = new BD({ formats: ['qr_code', 'micro_qr_code', 'aztec', 'data_matrix'] });
      if ((await det.detect(src)).length) return true;
    } catch {
      /* fall through to jsQR */
    }
  }
  const { w, h } = sizeOf(src);
  if (!w || !h) return false;
  const tries: [number, number, number, number, number][] = [[0, 0, w, h, 1000]];
  if (Math.max(w, h) > 900) {
    const tw = w * 0.6, th = h * 0.6;
    for (const fx of [0, 0.4]) for (const fy of [0, 0.4]) tries.push([w * fx, h * fy, tw, th, 900]);
  }
  for (const [sx, sy, sw, sh, max] of tries) {
    const d = pixels(src, sx, sy, sw, sh, max);
    if (jsQR(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' })) return true;
    await new Promise((r) => setTimeout(r, 0));
  }
  return false;
}
