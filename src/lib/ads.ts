/**
 * Ad slots: built for later, switched OFF.
 *
 * The owner decided (Dec 15, 2026) to have ad placements ready for the future
 * but to show no ads now. So: every slot is defined here with its place and
 * sizes, the admin can manage them, and the global switch `enabled` is false.
 * While it is false, AdSlot renders nothing at all (no empty box, no layout
 * shift, no third-party script), and the site copy keeps saying "no ads".
 *
 * Rules that hold even when ads are on (they protect SEO, Core Web Vitals and
 * the "free and clean" promise):
 *  - never on the card itself, in the editor canvas, in exports or on the
 *    recipient page that shows someone's card;
 *  - space is reserved with a fixed min-height so nothing jumps (CLS 0);
 *  - lazy: the provider script loads only when a slot nears the viewport and
 *    only after the visitor allowed advertising cookies (separate consent);
 *  - at most one slot in view on phones.
 */
export type AdProvider = 'none' | 'adsense' | 'yandex' | 'custom';
export type AdSize = { w: number; h: number; label: string };
export type AdSlotDef = {
  id: string;
  label: string;
  where: string;
  /** Sizes by breakpoint: the first that fits the container is used. */
  desktop: AdSize[];
  mobile: AdSize[];
  /** Pages the slot may appear on (route prefixes, without locale). */
  pages: string[];
  enabled: boolean;
  /** Provider-specific unit id (AdSense data-ad-slot, Yandex blockId) or custom HTML key. */
  unit?: string;
};
export type AdsConfig = { enabled: boolean; provider: AdProvider; client?: string; slots: AdSlotDef[] };

const S = (w: number, h: number, label: string): AdSize => ({ w, h, label });

export const AD_SLOTS: AdSlotDef[] = [
  { id: 'occasion-after-grid', label: 'Occasion page, after the first designs', where: 'Between the first 12 card designs and the rest', desktop: [S(728, 90, 'Leaderboard'), S(970, 90, 'Large leaderboard')], mobile: [S(320, 100, 'Large mobile banner'), S(300, 250, 'Medium rectangle')], pages: ['/cards/'], enabled: false },
  { id: 'ideas-inline', label: 'Message ideas, inside the list', where: 'After every 15th message idea, at most 3 per page', desktop: [S(728, 90, 'Leaderboard')], mobile: [S(300, 250, 'Medium rectangle')], pages: ['/what-to-write/'], enabled: false },
  { id: 'article-side', label: 'Guides, right column', where: 'Sticky right column on wide screens only', desktop: [S(300, 600, 'Half page'), S(300, 250, 'Medium rectangle')], mobile: [], pages: ['/guides/', '/calendar/'], enabled: false },
  { id: 'download-wait', label: 'Download screen, while a video renders', where: 'Under the progress bar while an MP4 or GIF is being made', desktop: [S(300, 250, 'Medium rectangle')], mobile: [S(300, 250, 'Medium rectangle')], pages: ['/make/'], enabled: false },
  { id: 'home-below-fold', label: 'Home, below the fold', where: 'Above the footer of the home page', desktop: [S(970, 250, 'Billboard'), S(728, 90, 'Leaderboard')], mobile: [S(320, 100, 'Large mobile banner')], pages: ['/'], enabled: false },
];

/** Places that must never carry ads, whatever the admin sets. */
export const AD_FORBIDDEN = ['/c/', '/g/', '/legal/', '/editor-canvas', '/export'];

export const DEFAULT_ADS: AdsConfig = { enabled: false, provider: 'none', slots: AD_SLOTS };

/** Decides whether a slot may render on a path. Global switch first, then the slot, then the hard bans. */
export function slotActive(cfg: AdsConfig, id: string, path: string, adConsent: boolean): AdSlotDef | null {
  if (!cfg.enabled || cfg.provider === 'none' || !adConsent) return null;
  const p = path.replace(/^\/[a-z]{2}(-[a-z]{2,4})?\//, '/');
  if (AD_FORBIDDEN.some((f) => p.startsWith(f))) return null;
  const s = cfg.slots.find((x) => x.id === id);
  if (!s || !s.enabled || !s.unit) return null;
  return s.pages.some((x) => (x === '/' ? p === '/' : p.startsWith(x))) ? s : null;
}

/** Reserved box height for a slot at a viewport width, so the layout never shifts. */
export function reservedHeight(s: AdSlotDef, viewport: number) {
  const sizes = viewport < 768 ? s.mobile : s.desktop;
  return sizes.length ? Math.max(...sizes.map((z) => z.h)) : 0;
}
