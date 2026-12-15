/**
 * Optional product analytics and session recording, strictly opt-in.
 *
 * Nothing loads unless BOTH are true:
 *  1. the owner has set at least one provider ID (PUBLIC_CLARITY_ID,
 *     PUBLIC_METRIKA_ID, PUBLIC_POSTHOG_KEY), and
 *  2. the visitor pressed "Allow" in the consent banner.
 *
 * Recordings never contain what people write: card text, message fields and
 * every input are masked for all three providers (elements marked
 * data-private, plus all inputs and textareas). The card canvas is pixels,
 * which none of these recorders capture.
 *
 * Cookieless Cloudflare Web Analytics (page views only) is separate and needs
 * no consent; it is configured in the Cloudflare dashboard, not here.
 */
export type AnalyticsConfig = { clarityId?: string; metrikaId?: string; posthogKey?: string; posthogHost?: string };
export type Consent = 'granted' | 'denied' | null;

const KEY = 'yw-consent-v1';
const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export function analyticsConfig(): AnalyticsConfig {
  const w = (globalThis as { __YW_ANALYTICS?: AnalyticsConfig }).__YW_ANALYTICS ?? {};
  return {
    clarityId: w.clarityId ?? env.PUBLIC_CLARITY_ID ?? '',
    metrikaId: w.metrikaId ?? env.PUBLIC_METRIKA_ID ?? '',
    posthogKey: w.posthogKey ?? env.PUBLIC_POSTHOG_KEY ?? '',
    posthogHost: w.posthogHost ?? env.PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com',
  };
}
export const analyticsEnabled = (c = analyticsConfig()) => !!(c.clarityId || c.metrikaId || c.posthogKey);

export function getConsent(): Consent {
  try { const v = localStorage.getItem(KEY); return v === 'granted' || v === 'denied' ? v : null; } catch { return null; }
}
export function setConsent(v: 'granted' | 'denied') {
  try { localStorage.setItem(KEY, v); } catch { /* private mode: ask again next visit */ }
  if (v === 'granted') loadAnalytics();
  else revoke();
}

/** Selector for everything a recorder must never capture. */
export const PRIVATE_SELECTOR = '[data-private], input, textarea, [contenteditable]';

let loaded = false;
function script(src: string) {
  const s = document.createElement('script');
  s.async = true; s.src = src; s.crossOrigin = 'anonymous';
  document.head.appendChild(s);
}

/** Marks private elements with each provider's own masking hooks. Call after the DOM changes. */
export function markPrivate(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(PRIVATE_SELECTOR).forEach((el) => {
    el.setAttribute('data-clarity-mask', 'true');
    el.classList.add('ym-hide-content', 'ym-disable-keys', 'ph-no-capture');
  });
}

export function loadAnalytics() {
  if (loaded || getConsent() !== 'granted') return;
  const c = analyticsConfig();
  if (!analyticsEnabled(c)) return;
  loaded = true;
  markPrivate();
  new MutationObserver((m) => m.forEach((r) => r.addedNodes.forEach((n) => n instanceof HTMLElement && markPrivate(n.parentElement ?? n))))
    .observe(document.body, { childList: true, subtree: true });

  const w = window as any;
  if (c.clarityId && /^[a-z0-9]{6,20}$/i.test(c.clarityId)) {
    w.clarity = w.clarity || function (...a: unknown[]) { (w.clarity.q = w.clarity.q || []).push(a); };
    script(`https://www.clarity.ms/tag/${c.clarityId}`);
    w.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  }
  if (c.metrikaId && /^\d{5,12}$/.test(c.metrikaId)) {
    w.ym = w.ym || function (...a: unknown[]) { (w.ym.a = w.ym.a || []).push(a); };
    w.ym.l = Date.now();
    script('https://mc.yandex.ru/metrika/tag.js');
    w.ym(Number(c.metrikaId), 'init', { webvisor: true, clickmap: true, trackLinks: true, accurateTrackBounce: true, defer: false });
  }
  if (c.posthogKey && /^phc_[A-Za-z0-9]{20,}$/.test(c.posthogKey)) {
    const host = /^https:\/\/[a-z0-9.-]+$/i.test(c.posthogHost ?? '') ? c.posthogHost! : 'https://eu.i.posthog.com';
    w.posthog = w.posthog || [];
    w.posthog._i = [[c.posthogKey, {
      api_host: host, person_profiles: 'identified_only', persistence: 'localStorage',
      session_recording: { maskAllInputs: true, maskTextSelector: PRIVATE_SELECTOR },
      mask_all_text: false, autocapture: { dom_event_allowlist: ['click'] },
    }, 'posthog']];
    script(`${host.replace('.i.posthog.com', '-assets.i.posthog.com')}/static/array.js`);
  }
}

function revoke() {
  const w = window as any;
  try { w.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }); } catch { /* not loaded */ }
  try { w.posthog?.opt_out_capturing?.(); } catch { /* not loaded */ }
  // Metrika has no runtime opt-out; it stops on the next page load because we no longer load it.
}
