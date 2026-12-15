/**
 * Admin panel (preview). In production it lives at /admin/ behind Cloudflare
 * Access (only the owner's sign-in gets through) and saves to Cloudflare KV
 * through /api/admin/*. In this preview it saves to this browser only and the
 * statistics are sample numbers, labelled as such.
 */
import { OCCASIONS } from '../src/data/occasions';
import { TEMPLATES } from '../src/data/templates';
import STICKER_DATA from '../src/data/stickers.json';
import { AD_SLOTS, DEFAULT_ADS, reservedHeight, type AdsConfig, type AdProvider } from '../src/lib/ads';
import { SITE_URL } from '../src/config/site';

type Pack = { id: string; label?: string; license: string; source?: string; attribution?: string; items: { id: string; file: string }[] };
const PACKS = (STICKER_DATA as unknown as { packs: Pack[] }).packs;
const title = (slug: string) => slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const fmt = (n: number) => n.toLocaleString('en');

type Store = { ads: AdsConfig; analytics: { clarityId: string; metrikaId: string; posthogKey: string }; featured: string[]; hiddenTpl: string[]; hiddenPacks: string[] };
const KEY = 'yw-admin-preview';
function load(): Store {
  const d: Store = { ads: structuredClone(DEFAULT_ADS), analytics: { clarityId: '', metrikaId: '', posthogKey: '' }, featured: [], hiddenTpl: [], hiddenPacks: [] };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { Object.assign(d, s); d.ads.slots = AD_SLOTS.map((a) => ({ ...a, ...(s.ads?.slots?.find((x: { id: string }) => x.id === a.id) ?? {}) })); } } catch { /* fresh */ }
  return d;
}
let st = load();
const save = () => { localStorage.setItem(KEY, JSON.stringify(st)); toast('Saved'); };

/* ---------- sample statistics (deterministic) ---------- */
function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const R = rng(7);
const DAYS = 30;
const visits = Array.from({ length: DAYS }, (_, i) => Math.round(820 + i * 38 + R() * 260 + (i % 7 >= 5 ? 240 : 0)));
const made = visits.map((v) => Math.round(v * (0.31 + R() * 0.05)));
const shared = made.map((m) => Math.round(m * (0.44 + R() * 0.06)));
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

function lineChart(series: { name: string; data: number[]; cls: string }[]) {
  const W = 720, H = 220, P = 28;
  const max = Math.max(...series.flatMap((s) => s.data)) * 1.1;
  const x = (i: number) => P + (i * (W - P * 2)) / (DAYS - 1);
  const y = (v: number) => H - P - (v / max) * (H - P * 2);
  const grid = [0.25, 0.5, 0.75, 1].map((f) => `<line x1="${P}" x2="${W - P}" y1="${y(max * f / 1.1)}" y2="${y(max * f / 1.1)}" class="gl"/><text x="${P - 6}" y="${y(max * f / 1.1) + 4}" class="ax" text-anchor="end">${fmt(Math.round(max * f / 1.1))}</text>`).join('');
  const lines = series.map((s) => `<path d="${s.data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}" class="ln ${s.cls}"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Daily visits, cards made and cards shared over 30 days">${grid}${lines}</svg>
  <div class="legend">${series.map((s) => `<span><i class="${s.cls}"></i>${s.name}</span>`).join('')}</div>`;
}
function bars(rows: [string, number][]) {
  const max = Math.max(...rows.map((r) => r[1]));
  return `<div class="bars">${rows.map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><i style="--w:${(v / max) * 100}%"></i><b>${fmt(v)}</b></div>`).join('')}</div>`;
}

/* ---------- sections ---------- */
const SECTIONS: [string, string][] = [['overview', 'Overview'], ['behaviour', 'Behaviour'], ['templates', 'Templates'], ['media', 'Media'], ['ads', 'Ad slots'], ['moderation', 'Reports'], ['settings', 'Settings']];
let sec = location.hash.slice(1) || 'overview';
const SAMPLE = '<p class="sample">Sample numbers. After deploy this reads Cloudflare Web Analytics and the card database.</p>';

function overview() {
  const top = OCCASIONS.slice(0, 8).map((o, i) => [title(o.slug), Math.round(4200 / (i + 1.3))] as [string, number]);
  const langs: [string, number][] = [['English', 41], ['Spanish', 14], ['Portuguese (Brazil)', 9], ['Russian', 7], ['Hindi', 6], ['Arabic', 5], ['Indonesian', 4], ['Other 11', 14]];
  return `${SAMPLE}
  <div class="kpis">
    <div class="kpi"><small>Visits, 30 days</small><b>${fmt(sum(visits))}</b><em class="up">+18%</em></div>
    <div class="kpi"><small>Cards made</small><b>${fmt(sum(made))}</b><em class="up">+22%</em></div>
    <div class="kpi"><small>Cards shared</small><b>${fmt(sum(shared))}</b><em class="up">+15%</em></div>
    <div class="kpi"><small>Made from a shared card</small><b>${((sum(made) * 0.17) / sum(shared) * 100).toFixed(1)}%</b><em>viral loop</em></div>
  </div>
  <section class="panel"><h2>Last 30 days</h2>${lineChart([{ name: 'Visits', data: visits, cls: 's1' }, { name: 'Cards made', data: made, cls: 's2' }, { name: 'Shared', data: shared, cls: 's3' }])}</section>
  <div class="two">
    <section class="panel"><h2>Top occasions</h2>${bars(top)}</section>
    <section class="panel"><h2>Languages, % of visits</h2>${bars(langs)}</section>
  </div>
  <div class="two">
    <section class="panel"><h2>Downloads by format</h2>${bars([['PNG', 5120], ['MP4', 3380], ['PDF', 1460], ['GIF', 980]])}</section>
    <section class="panel"><h2>Where visitors come from</h2>${bars([['Google', 6100], ['Shared cards', 3900], ['ChatGPT and other AI', 1250], ['Pinterest', 880], ['Bing', 610], ['Direct', 540]])}</section>
  </div>`;
}

function behaviour() {
  const a = st.analytics;
  const on = !!(a.clarityId || a.metrikaId || a.posthogKey);
  return `<section class="panel"><h2>Session recordings and heatmaps</h2>
    <p class="lead">Each tool starts only for visitors who press Allow in the consent banner. Card text and every input box are always masked. ${on ? '' : 'All are off now, so no banner is shown and nothing is recorded.'}</p>
    <div class="form">
      ${field('clarityId', 'Microsoft Clarity project ID', a.clarityId, 'e.g. abcd1234ef', 'Free, unlimited recordings and heatmaps.')}
      ${field('metrikaId', 'Yandex Metrica counter ID', a.metrikaId, 'e.g. 98765432', 'Webvisor recordings; strongest for Russian-speaking visitors.')}
      ${field('posthogKey', 'PostHog project key', a.posthogKey, 'phc_…', 'Funnels and recordings, EU hosting, 5,000 free recordings a month.')}
    </div>
    <div class="row"><button class="btn" data-save="analytics">Save</button></div>
  </section>
  <section class="panel"><h2>Open the recordings</h2>
    <p class="lead">Recordings are watched in each tool's own dashboard. These links open once the IDs above are set.</p>
    <div class="links">
      ${a.clarityId ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://clarity.microsoft.com/projects/view/${encodeURIComponent(a.clarityId)}/impressions">Clarity recordings</a>` : '<span class="btn ghost off">Clarity: not set</span>'}
      ${a.metrikaId ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://metrika.yandex.ru/stat/visor?id=${encodeURIComponent(a.metrikaId)}">Metrica Webvisor</a>` : '<span class="btn ghost off">Metrica: not set</span>'}
      ${a.posthogKey ? '<a class="btn ghost" target="_blank" rel="noopener" href="https://eu.posthog.com/replay">PostHog replays</a>' : '<span class="btn ghost off">PostHog: not set</span>'}
    </div>
  </section>
  <section class="panel"><h2>Editor funnel</h2>${SAMPLE}${bars([['Opened the editor', 10000], ['Changed text', 7400], ['Added an effect or sticker', 5200], ['Downloaded or shared', 4100], ['Recipient made their own', 690]])}</section>`;
}
function field(id: string, label: string, val: string, ph: string, hint: string) {
  return `<label class="fld"><span>${label}</span><input data-an="${id}" value="${esc(val)}" placeholder="${esc(ph)}" spellcheck="false" autocomplete="off"><small>${hint}</small></label>`;
}

let tplQ = '';
function templates() {
  const list = TEMPLATES.filter((t) => !tplQ || (t.id + ' ' + t.occasion).toLowerCase().includes(tplQ));
  const byOcc = OCCASIONS.map((o) => [title(o.slug), TEMPLATES.filter((t) => t.occasion === o.slug).length] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 10);
  return `<div class="kpis"><div class="kpi"><small>Designs</small><b>${fmt(TEMPLATES.length)}</b></div><div class="kpi"><small>Occasions</small><b>${OCCASIONS.length}</b></div><div class="kpi"><small>Featured</small><b>${st.featured.length}</b></div><div class="kpi"><small>Hidden</small><b>${st.hiddenTpl.length}</b></div></div>
  <section class="panel"><h2>Designs per occasion</h2>${bars(byOcc)}</section>
  <section class="panel"><div class="head"><h2>All designs</h2><input class="search" data-q="tpl" placeholder="Search designs" value="${esc(tplQ)}"></div>
  <table><thead><tr><th>Design</th><th>Occasion</th><th>Featured</th><th>Shown</th></tr></thead><tbody>
  ${list.slice(0, 60).map((t) => `<tr><td>${esc(t.id)}</td><td>${esc(title(t.occasion))}</td><td>${sw('feat', t.id, st.featured.includes(t.id))}</td><td>${sw('tpl', t.id, !st.hiddenTpl.includes(t.id))}</td></tr>`).join('')}
  </tbody></table>${list.length > 60 ? `<p class="lead">Showing 60 of ${fmt(list.length)}. Search to find others.</p>` : ''}</section>`;
}
function media() {
  return `<section class="panel"><h2>Sticker packs</h2><p class="lead">Every pack has a license entry in docs/LICENSES.md. Turning a pack off hides it in the editor; cards already made keep their stickers.</p>
  <div class="packs">${PACKS.map((p) => `<div class="pack"><div class="thumbs">${p.items.slice(0, 6).map((i) => `<img src="${esc(i.file)}" alt="" loading="lazy" width="40" height="40">`).join('')}</div><div><b>${esc(p.label ?? p.id)}</b><small>${fmt(p.items.length)} stickers · ${esc(p.license ?? '')}</small></div>${sw('pack', p.id, !st.hiddenPacks.includes(p.id))}</div>`).join('')}</div></section>
  <section class="panel"><h2>Uploads</h2><p class="lead">New packs are added to the repository with their license, so every file stays traceable. Uploading from here comes with the storage setup (Cloudflare R2).</p></section>`;
}
function ads() {
  const a = st.ads;
  const providers: [AdProvider, string][] = [['none', 'None'], ['adsense', 'Google AdSense'], ['yandex', 'Yandex Advertising Network'], ['custom', 'Direct sponsor (own banner)']];
  return `<section class="panel warn"><div class="head"><div><h2>Ads are ${a.enabled ? 'on' : 'off'}</h2><p class="lead">${a.enabled ? 'Slots that are switched on and have a unit ID show ads to visitors who allowed advertising cookies.' : 'Nothing is shown anywhere, no ad script loads and no space is reserved. The site keeps saying "no ads".'}</p></div>${sw('ads-on', 'all', a.enabled)}</div>
  <div class="form"><label class="fld"><span>Ad network</span><select data-ads="provider">${providers.map(([v, l]) => `<option value="${v}"${v === a.provider ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
  <label class="fld"><span>Publisher ID</span><input data-ads="client" value="${esc(a.client ?? '')}" placeholder="ca-pub-… or R-A-…" spellcheck="false"></label></div></section>
  <section class="panel"><h2>Places</h2><p class="lead">Never on a card, in the editor, in downloads or on a page that shows someone's card. Space is reserved, so pages don't jump when an ad loads.</p>
  <div class="slots">${a.slots.map((s) => `<div class="slot"><div class="sl-h"><b>${esc(s.label)}</b>${sw('slot', s.id, s.enabled)}</div><small>${esc(s.where)}</small>
    <div class="sizes">${s.desktop.map((z) => `<span title="${esc(z.label)}">Desktop ${z.w}×${z.h}</span>`).join('')}${s.mobile.map((z) => `<span title="${esc(z.label)}">Phone ${z.w}×${z.h}</span>`).join('')}${s.mobile.length ? '' : '<span class="no">Not on phones</span>'}</div>
    <div class="mock">${s.desktop[0] ? `<i style="aspect-ratio:${s.desktop[0].w}/${s.desktop[0].h};width:${Math.min(100, s.desktop[0].w / 9.7)}%">${s.desktop[0].w}×${s.desktop[0].h}</i>` : ''}</div>
    <label class="fld"><span>Unit ID</span><input data-unit="${s.id}" value="${esc(s.unit ?? '')}" placeholder="from the ad network" spellcheck="false"></label>
    <small>Reserved height: ${reservedHeight(s, 1280)} px desktop, ${reservedHeight(s, 390)} px phone</small></div>`).join('')}</div>
  <div class="row"><button class="btn" data-save="ads">Save</button></div></section>`;
}
function moderation() {
  return `<section class="panel"><h2>Reports</h2><div class="empty"><b>No reports</b><p>When someone presses Report on a shared card, it appears here with the reason. You can hide the card at once, then delete it or restore it. Takedown requests by email are logged here too.</p></div></section>
  <section class="panel"><h2>Automatic checks</h2><div class="bars"><div class="bar"><span>Photos with QR codes refused</span><i style="--w:0%"></i><b>0</b></div><div class="bar"><span>Links removed from text</span><i style="--w:0%"></i><b>0</b></div><div class="bar"><span>Nudity filter blocks</span><i style="--w:0%"></i><b>0</b></div></div><p class="lead">Counts start after deploy.</p></section>`;
}
function settings() {
  return `<section class="panel"><h2>Site</h2><div class="form">
  <label class="fld"><span>Domain</span><input value="${esc(SITE_URL)}" readonly><small>Set with PUBLIC_SITE_URL in Cloudflare Pages settings.</small></label>
  <label class="fld"><span>Who can open this panel</span><input value="Owner only, through Cloudflare Access" readonly><small>Set up once in Cloudflare Zero Trust: Access → Applications → ${esc(new URL(SITE_URL).host)}/admin.</small></label></div></section>`;
}
const sw = (kind: string, id: string, on: boolean) => `<button class="sw" role="switch" aria-checked="${on}" data-sw="${kind}" data-id="${esc(id)}" aria-label="${on ? 'On' : 'Off'}"><i></i></button>`;

function render() {
  $('#nav').innerHTML = SECTIONS.map(([k, l]) => `<a href="#${k}" aria-current="${k === sec ? 'page' : 'false'}">${l}</a>`).join('');
  $('#title').textContent = SECTIONS.find((s) => s[0] === sec)?.[1] ?? '';
  const f = { overview, behaviour, templates, media, ads, moderation, settings }[sec as 'overview'] ?? overview;
  $('#main').innerHTML = f();
  ($('#nav').querySelector('[aria-current=page]') as HTMLElement | null)?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function toast(m: string) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout((toast as any).h); (toast as any).h = setTimeout(() => (t.hidden = true), 1600); }

window.addEventListener('hashchange', () => { sec = location.hash.slice(1) || 'overview'; render(); window.scrollTo(0, 0); });
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button') as HTMLElement | null;
  if (!b) return;
  if (b.dataset.sw) {
    const id = b.dataset.id!; const on = b.getAttribute('aria-checked') !== 'true';
    const tog = (arr: string[], v: string, add: boolean) => (add ? [...new Set([...arr, v])] : arr.filter((x) => x !== v));
    if (b.dataset.sw === 'feat') st.featured = tog(st.featured, id, on);
    if (b.dataset.sw === 'tpl') st.hiddenTpl = tog(st.hiddenTpl, id, !on);
    if (b.dataset.sw === 'pack') st.hiddenPacks = tog(st.hiddenPacks, id, !on);
    if (b.dataset.sw === 'slot') st.ads.slots = st.ads.slots.map((s) => (s.id === id ? { ...s, enabled: on } : s));
    if (b.dataset.sw === 'ads-on') {
      if (on && !confirm('Turn ads on? Visitors will see ads in the places that are switched on and have a unit ID.')) return;
      st.ads.enabled = on;
    }
    save(); render();
  }
  if (b.dataset.save === 'analytics') {
    document.querySelectorAll<HTMLInputElement>('[data-an]').forEach((i) => ((st.analytics as Record<string, string>)[i.dataset.an!] = i.value.trim()));
    save(); render();
  }
  if (b.dataset.save === 'ads') {
    document.querySelectorAll<HTMLInputElement>('[data-unit]').forEach((i) => (st.ads.slots = st.ads.slots.map((s) => (s.id === i.dataset.unit ? { ...s, unit: i.value.trim() } : s))));
    st.ads.provider = ($('[data-ads=provider]') as unknown as HTMLSelectElement).value as AdProvider;
    st.ads.client = ($('[data-ads=client]') as HTMLInputElement).value.trim();
    save(); render();
  }
});
document.addEventListener('input', (e) => {
  const i = e.target as HTMLInputElement;
  if (i.dataset.q === 'tpl') { tplQ = i.value.toLowerCase(); const pos = i.selectionStart; render(); const n = $('[data-q=tpl]') as HTMLInputElement; n.focus(); n.setSelectionRange(pos, pos); }
});
render();
