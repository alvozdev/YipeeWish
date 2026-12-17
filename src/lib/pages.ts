// Shared data for the static SEO pages (src/pages) and the thumbnail
// renderer (scripts/render-thumbs.mjs). Node-safe: no browser APIs.
import { OCCASIONS, OCCASION_BY_SLUG, type Occasion } from '../data/occasions';
import { templatesFor, premiumTemplatesFor, type Template } from '../data/templates';
import { HOLIDAY_2027, HOLIDAYS_2027, type HolidayRow } from '../data/holidays';

export const KIND_LABEL: Record<Occasion['kind'], string> = {
  everyday: 'Everyday',
  life: 'Life events',
  holiday: 'Holidays',
};

/** Daily wishes are everyday occasions people send on an ordinary day. */
export const DAILY = new Set([
  'good-morning', 'good-afternoon', 'good-evening', 'good-night', 'have-a-nice-day', 'happy-monday',
  'happy-friday', 'happy-weekend', 'blessed-sunday', 'jumma-mubarak', 'miss-you', 'sending-hugs', 'cheer-up',
]);

export const GROUPS: { id: string; label: string; test: (o: Occasion) => boolean }[] = [
  { id: 'daily', label: 'Daily wishes', test: (o) => DAILY.has(o.slug) },
  { id: 'feelings', label: 'Feelings and thanks', test: (o) => o.kind === 'everyday' && !DAILY.has(o.slug) },
  { id: 'life', label: 'Life events', test: (o) => o.kind === 'life' },
  { id: 'holidays', label: 'Holidays', test: (o) => o.kind === 'holiday' },
];

export const groupOf = (o: Occasion) => GROUPS.find((g) => g.test(o))!;

/** Templates shown on an occasion page: one per layout first, then the rest. */
export function pickTemplates(slug: string, n = 8): Template[] {
  const all = templatesFor(slug).filter((t) => !t.premium);
  const seen = new Set<string>();
  const first: Template[] = [];
  const rest: Template[] = [];
  for (const t of all) {
    if (!seen.has(t.layout)) { seen.add(t.layout); first.push(t); } else rest.push(t);
  }
  return [...first, ...rest].slice(0, n);
}

/** Every template that gets a pre-rendered thumbnail. */
export const THUMB_TEMPLATES = (): Template[] => OCCASIONS.flatMap((o) => [...pickTemplates(o.slug), ...premiumTemplatesFor(o.slug)]);

export function makeLink(templateId: string, recipient?: string) {
  const query = new URLSearchParams({ t: templateId });
  if (recipient) query.set('for', recipient);
  return `/?${query.toString()}#editor`;
}

export const premiumThumb = (template: Template, recipient?: string) =>
  `/thumbs/${template.id}${recipient ? `--${recipient}` : ''}.webp`;

// One editorial design per style, selected from different occasions where possible.
export function groupPremium(test: (occasion: Occasion) => boolean, preferred: readonly string[] = [], exclude: ReadonlySet<string> = new Set()) {
  const occasions = OCCASIONS.filter((o) => test(o) && !exclude.has(o.slug));
  const slugs = [...new Set([...preferred.filter((slug) => occasions.some((o) => o.slug === slug)), ...occasions.map((o) => o.slug)])];
  return Array.from({ length: Math.min(4, slugs.length) }, (_, i) => premiumTemplatesFor(slugs[i])[i])
    .filter((t): t is Template => Boolean(t));
}

/** Related occasions: same group first, then the same kind. */
export function related(o: Occasion, n = 6): Occasion[] {
  const g = groupOf(o);
  const same = OCCASIONS.filter((x) => x.slug !== o.slug && g.test(x));
  const kin = OCCASIONS.filter((x) => x.slug !== o.slug && !g.test(x) && x.kind === o.kind);
  // Holidays: prefer the ones closest in the 2027 calendar.
  if (o.kind === 'holiday') {
    const d = firstDate(o.slug);
    if (d) same.sort((a, b) => Math.abs(dayDiff(firstDate(a.slug), d)) - Math.abs(dayDiff(firstDate(b.slug), d)));
  }
  return [...same, ...kin].slice(0, n);
}

const firstDate = (slug: string) => HOLIDAY_2027.get(slug)?.rows[0]?.date ?? '';
const dayDiff = (a: string, b: string) => (a && b ? (Date.parse(a) - Date.parse(b)) / 864e5 : 9999);

export const holiday2027 = (slug: string) => HOLIDAY_2027.get(slug);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Saturday, February 6, 2027". Dates are calendar days, so read them in UTC. */
export function longDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z');
  return `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
export function shortDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z');
  return `${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}`;
}
export function rowText(r: HolidayRow): string {
  const span = r.end ? `${longDate(r.date)} to ${longDate(r.end)}` : longDate(r.date);
  return r.expected ? `${span} (expected)` : span;
}
export const monthOf = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];

/** Calendar entries: one per holiday and row, sorted by date. */
export function calendar2027() {
  return HOLIDAYS_2027.flatMap((h) => h.rows.map((r) => ({ slug: h.slug, ...r }))).sort((a, b) => a.date.localeCompare(b.date));
}

/** The next holidays on or after the build date (one entry per holiday). */
export function comingUp(n = 6, from = new Date().toISOString().slice(0, 10)) {
  const out: { slug: string; date: string; expected?: boolean }[] = [];
  for (const e of calendar2027()) {
    if (e.date < from || out.some((x) => x.slug === e.slug)) continue;
    out.push({ slug: e.slug, date: e.date, expected: e.expected });
    if (out.length === n) break;
  }
  return out;
}

export { OCCASIONS, OCCASION_BY_SLUG };

/** "a" or "an" before an occasion name ("an Easter card", "a Diwali card"). */
export const aOrAn = (word: string) => (/^[aeio]/i.test(word) || /^u[^n]/i.test(word) && !/^u[sk]/i.test(word) ? 'an' : 'a');
