# SEO & GEO playbook (engineering)

Status: draft for launch, written 2026-12-15. Owner-only steps are marked **[OWNER]**; everything else is engineering.
"GEO" here means being found, cited and recommended by AI assistants and agents (ChatGPT, Perplexity, Gemini / Google AI features, Copilot, Claude) as well as by classic search.

Companion docs: [GROWTH.md](./GROWTH.md) (the promotion plan), [CONTENT_SCHEMA.md](./CONTENT_SCHEMA.md) (content files and counts), `public/llms.txt`, `public/llms-full.txt`.

---

## 0. What the research says (and what it means for us)

| Finding | Source | What we do |
|---|---|---|
| Google: no special optimisation or "AI text files" are needed for AI Overviews / AI Mode; a page must be indexed and eligible for a snippet. Structured data must match visible text. | [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features) | Classic technical SEO is the foundation. Every fact we want quoted is in visible HTML text. |
| ChatGPT search: sites that block `OAI-SearchBot` are not shown in ChatGPT search answers; `GPTBot` is training only; `ChatGPT-User` is user-initiated and robots.txt may not apply. | [OpenAI: Overview of OpenAI crawlers](https://developers.openai.com/api/docs/bots) | Allow all three. |
| ChatGPT runs its own web index and a reading cache; its live reader does not execute JavaScript and strips JSON-LD; Bing still appears mainly in Deep Research. | [Search Engine Land, Aug 2026](https://searchengineland.com/chatgpt-retrieval-stack-index-cache-pages-485036), [Peec AI](https://peec.ai/blog/chatgpt-built-its-own-search-index) | Static, server-rendered HTML with facts in text (Astro SSG already does this). Bing is still worth doing, but it is not "the ChatGPT index". |
| Anthropic: `ClaudeBot` (training), `Claude-SearchBot` (search quality), `Claude-User` (fetches for a user). Blocking the last two reduces visibility in Claude's answers. | [Anthropic support](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) | Allow all three. |
| Perplexity: `PerplexityBot` indexes for search and is not used for training; `Perplexity-User` fetches for a user and generally ignores robots.txt. | [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers.md) | Allow. |
| Bing Webmaster Tools has an AI Performance report (citations in Copilot, Bing AI summaries, partners) and recommends IndexNow so AI systems use the current page version. | [Bing Webmaster blog, Feb 2026](https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview) | IndexNow on every deploy; track citations there. |
| Search Console now reports clicks/impressions from Google's generative AI features (AI Overviews, AI Mode), grouped by query theme. | [Search Engine Roundtable, Dec 2026](https://seroundtable.com/google-search-console-generative-ai-data-42650.html), [Google blog](https://developers.google.com/search/blog/2026/06/gen-ai-performance-reports) | KPI source for Google AI visibility. |
| llms.txt: a proposal (H1 + summary blockquote + H2 link lists, plus `.md` copies of pages). In an Ahrefs study of ~137k sites, 97% of llms.txt files got zero requests in a month; coding agents were the most frequent readers, and agents fetch the file when directed to it. Common Crawl found 584k files, half of them following the full structure. | [llmstxt.org](https://llmstxt.org/), [Ahrefs, Jun 2026](https://ahrefs.com/de/blog/llmstxt-study/), [Common Crawl, 2026](https://commoncrawl.org/blog/a-content-analysis-of-llms-txt-files-from-the-july-2026-crawl-archive) | Ship llms.txt because it is cheap and agents do use it when pointed at it, but do not expect it to move search or citations on its own. Link to it (footer, /developers/, API, MCP instructions, GitHub). The real agent levers are the deep link, the API and the MCP server. |
| Google removed FAQ rich results on 2026-05-07; HowTo rich results were removed in 2023. Markup is ignored, not penalised. | [SER, May 2026](https://www.seroundtable.com/google-drops-faq-rich-results-41298.html), [Google, 2023](https://developers.google.com/search/blog/2023/08/howto-faq-changes), [SEJ](https://www.searchenginejournal.com/google-completely-removes-how-to-rich-results/496479/) | Keep visible FAQ and steps (they help people and answer engines). FAQPage markup optional; no HowTo markup. |
| Scaled content abuse = "many pages generated for the primary purpose of manipulating search rankings"; doorway abuse = pages made to rank for similar queries. AI-assisted content must add value and be fact-checked, including titles, descriptions, structured data and alt text. | [Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies), [Google: gen-AI content](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content) | The quality gate in §3 decides which programmatic pages exist at all. |

---

## 1. URL scheme

- Host: `https://yipeewish.space` only. `www.` → 301 to apex. HTTP → HTTPS (Cloudflare "Always Use HTTPS").
- English has no prefix. Other languages use the lower-case codes from `src/i18n/locales.ts`: `/es/ /pt-br/ /fr/ /de/ /it/ /ru/ /tr/ /ar/ /hi/ /id/ /ja/ /ko/ /zh-hans/ /vi/ /pl/ /th/ /nl/`. Never Ukrainian. `/en/...` → 301 to the unprefixed URL.
- Trailing slash always (`trailingSlash: 'always'` in `astro.config.mjs`). The non-slash form 301s to the slash form **with the query string preserved** (test this for `/make?…`).
- Slugs are ASCII, lower-case, hyphenated, and English in every language (`/es/cards/birthday/`, not `/es/tarjetas/cumpleanos/`). Localised slugs would multiply the routing and redirect work for 18 languages; the title, H1 and content carry the local keywords.
- Lower-case only; upper-case paths 301 to lower-case.

| Page type | Path (English; prefix `/{lang}` for others) | Indexable |
|---|---|---|
| Home | `/` | yes |
| All occasions hub | `/cards/` | yes |
| Occasion | `/cards/{occasion}/` | yes |
| Occasion × recipient | `/cards/{occasion}/{recipient}/` | yes, if gate passes |
| Occasion × style | `/cards/{occasion}/style/{style}/` | yes, if gate passes |
| Occasion × recipient × style | `/cards/{occasion}/{recipient}/{style}/` | only if gate passes (expect few) |
| What to write | `/what-to-write/{occasion}/` | yes |
| What to write × recipient | `/what-to-write/{occasion}/{recipient}/` | yes, if gate passes |
| Video greetings | `/video-greetings/{occasion}/` | yes (occasions with `video: true`) |
| Template (watch/preview page) | `/templates/{templateId}/` | yes, if gate passes |
| Recipient hub | `/for/{recipient}/` | yes |
| Holiday calendar | `/calendar/{year}/` (2027–2030) | yes |
| Gallery index / item | `/gallery/`, `/gallery/page/{n}/`, `/gallery/{id}/` | yes (moderated items only) |
| Free alternative pages | `/alternatives/{competitor}/` | yes (see GROWTH.md rules) |
| About / free / partners | `/about/`, `/why-free/`, `/partners/` | yes |
| Developers & agents | `/developers/` | yes |
| Legal | `/legal/{privacy,terms,content-policy,dmca,accessibility}/` | yes (low priority) |
| Editor | `/make/` | **noindex** |
| Shared user card | `/c/{id}/` | **noindex** |
| Group card / manage | `/g/{id}/`, `/g/{id}/manage/…` | **noindex** |
| API, MCP | `/api/…`, `/mcp` | not HTML; disallowed for crawlers except the OpenAPI file |
| Markdown copies (§10) | `/cards/{occasion}/index.md` etc. | `noindex` header, canonical to HTML |

(`/c/` and `/g/` are proposed path names; keep them in sync with the share code.)

Valid `{style}` values = the template tags in `src/data/templates.ts`: `cute colorful elegant classic modern bold photo personal playful minimal magical night fun festive`. A style page should only be generated for tags that make sense to people searching (`cute`, `elegant`, `funny`→`fun`, `minimal`, `classic`, `modern`, `festive`); map display names per language in `src/i18n/ui`.

---

## 2. Page types: required content

Every indexable page has: unique `<title>` (≤ 60 chars before the brand suffix), unique meta description (140–160 chars, says free + no signup/no watermark), one H1, breadcrumb, visible "last updated" date where content can change, a working "Make this card" button that opens `/make/` prefilled, OG/Twitter tags (§9), JSON-LD (§6), hreflang (§5).

| Page | Minimum unique content (gate) |
|---|---|
| Occasion | 2 intro paragraphs (60–100 words each, occasion-specific), ≥ 6 templates rendered as real previews, ≥ 12 messages, 4–6 FAQ, 4–5 how-to steps, holiday facts paragraph for holidays, links to what-to-write + video + recipient pages (counts from CONTENT_SCHEMA.md) |
| Occasion × recipient | recipient-specific title + 40–70-word intro, ≥ 8 messages written for that recipient (not shown on the parent page's message block), ≥ 3 templates chosen for the recipient |
| Occasion × style | ≥ 6 templates with that tag for the occasion, a 50–80-word style intro specific to the occasion, ≥ 6 messages matching the style's tone |
| Occasion × recipient × style | ≥ 4 templates and ≥ 6 messages not present on either parent page |
| What to write | ≥ 24 messages grouped by tone and recipient, 5–7 writing tips, sign-off ideas |
| What to write × recipient | ≥ 10 messages for that recipient + 3 recipient-specific tips |
| Video greetings | ≥ 3 sample videos with poster images and captions, how-to steps, export formats (9:16 / 1:1 / 16:9, MP4/GIF) |
| Template | rendered preview image, description written from template data (layout, palette, occasion, mood), ≥ 4 messages suggested for it, related templates; generated only for templates that differ visually from siblings (see dedupe) |
| Calendar year | every supported occasion with its date(s) that year per region/language, verified against `src/data` calendar; Islamic and lunar dates labelled "expected" |
| Alternatives | see GROWTH.md: dated, factual, links to the competitor's own pricing page |

### Quality gate (build fails or page is skipped)

Implement in `scripts/audit-content.mjs` and the page generators:

1. **Counts**: the minimums above (and in CONTENT_SCHEMA.md). A page that misses them is not generated in that language — it is not noindexed, not canonicalised to the parent; it simply does not exist, is not in the sitemap and gets no hreflang entry.
2. **Near-duplicate check**: build the main-content text of every generated page (exclude header, footer, nav). Compare 5-word shingles against the parent and siblings; if Jaccard similarity ≥ 0.5 with any page, skip the more specific page. (0.5 is our threshold, not a Google number; tune after the first build report.)
3. **Template dedupe**: a template gets its own page only if its rendered thumbnail's perceptual hash differs from every other template page of the same occasion by a set minimum distance; otherwise it is only shown inside lists.
4. **Language completeness**: a localized page is generated only from native content in `content/<lang>/` (no machine fallback to English inside a non-English page). Mixed-language pages are never generated.
5. **Fact check**: dates, holiday facts and any number come from `src/data` or content files with a human review flag; AI-drafted copy is reviewed before merge (Google asks for this explicitly for AI-assisted text, metadata and alt text).
6. **Build report**: `npm run audit:content` prints, per language, pages generated vs skipped and the reason, so content work goes where it unlocks pages.

---

## 3. Internal linking

- Hub-and-spoke: Home → `/cards/` → occasion → recipient/style; occasion ↔ what-to-write ↔ video greetings ↔ recipient pages, both ways.
- Breadcrumbs on every page (HTML + `BreadcrumbList`).
- Home and `/cards/` show a "Coming up" block: the next 3–4 holidays for that language's markets, computed at build time. Schedule a daily rebuild (GitHub Actions cron → Cloudflare Pages deploy hook) so the block and `lastmod` stay current.
- Each occasion page links to 4–6 related occasions (same kind or season) and to its calendar entry.
- Recipient hubs (`/for/mom/`) link to every occasion page for that recipient that exists.
- Language switcher links to the same page in the other language if it exists, otherwise to that language's home. It is a list of plain `<a href>` links (crawlable), not a JS-only menu.
- Anchors are descriptive and varied ("birthday messages for Dad", not "click here"); no keyword-stuffed footer link blocks.
- No internal links to `/c/`, `/g/`, or prefilled `/make/?…` URLs from indexable pages except the generic "Make this card" buttons (those carry `rel="nofollow"` because `/make/` is noindex).
- Partner link to pixPLace: one editorial section on `/partners/` plus a contextual mention where relevant; not a sitewide footer link.

---

## 4. robots.txt and AI crawlers

Serve `public/robots.txt`:

```text
# YippeeWish welcomes search engines and AI assistants.
# Agents: start at https://yipeewish.space/llms.txt

User-agent: *
Allow: /
Allow: /api/openapi.json
Disallow: /api/
Disallow: /mcp
Disallow: /g/*/manage/

Sitemap: https://yipeewish.space/sitemap-index.xml
```

Do **not** disallow `/make/`, `/c/` or `/g/`: they carry `noindex`, and a crawler must be allowed to fetch a page to see its `noindex`.

Why no per-bot groups: one `*` group that allows everything is the clearest stance, and a named group would replace (not add to) the `*` rules for that bot, which is a common source of accidental blocks.

### Stance: allow search/answer crawlers and training crawlers

| Crawler | Purpose | Our rule | What allowing means |
|---|---|---|---|
| Googlebot, Bingbot, YandexBot, Yeti (Naver) | search indexes | allow | eligibility for search and for Google AI Overviews / AI Mode and Copilot |
| OAI-SearchBot | ChatGPT search | allow | can be shown and linked in ChatGPT search answers |
| ChatGPT-User, Claude-User, Perplexity-User | fetch a page for a user's request | allow | assistants can open our pages when a user asks |
| Claude-SearchBot, PerplexityBot | answer-engine indexes | allow | citations in Claude and Perplexity |
| GPTBot, ClaudeBot, CCBot | training data | **allow** | our brand, URLs and "free, no signup" facts can enter model knowledge |
| Google-Extended | use in Gemini training/grounding, not Search | **allow** | it does not affect Google Search ranking ([SER](https://www.seroundtable.com/google-extended-seo-36865.html)) but affects Gemini's other uses |
| Applebot-Extended | Apple model training | **allow** | not used for search ranking ([SER](https://seroundtable.com/applebot-extended-search-ranking-42025.html)) |

**Trade-off, explained:** publishers block training crawlers to protect content they sell or monetise with ads. We sell nothing, show no ads and want assistants to *recommend* us. When a model is asked "free card maker with no signup" without browsing, it can only name services it learned about in training, so being in training data is a direct benefit. The cost is that our message texts can be learned and repeated without a link, and crawl bandwidth (static files on Cloudflare's edge, cheap for us). We accept that. Revisit only if crawlers cause measurable load or if content is being repackaged by a competitor.

**[OWNER] Cloudflare check (one time, then after any plan change):** in the Cloudflare dashboard, Security → Settings → "AI Crawler and Agent access policies", set Search, Agent and Training to **Allow** ([Cloudflare docs](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/)). Cloudflare introduced per-behaviour AI controls in 2026, with block defaults for some new domains on pages with ads ([changelog](https://developers.cloudflare.com/changelog/post/2026-07-01-ai-traffic-options/)); we have no ads, but verify. Keep Cloudflare's managed robots.txt **off** (it can add AI-training rules), keep "Bot Fight Mode" from challenging verified bots, then `curl -A "OAI-SearchBot" https://yipeewish.space/cards/birthday/` and confirm HTTP 200 with full HTML. Turnstile must only guard actions (share, report, gallery submit), never page views.

---

## 5. hreflang, canonical, noindex

### hreflang (HTML `<head>` only; do not also put it in sitemaps)

Google treats HTML tags, HTTP headers and sitemaps as equivalent and the set must be reciprocal and self-referencing ([Google](https://developers.google.com/search/docs/specialty/international/localized-versions)).

```html
<link rel="alternate" hreflang="en" href="https://yipeewish.space/cards/birthday/" />
<link rel="alternate" hreflang="es" href="https://yipeewish.space/es/cards/birthday/" />
<link rel="alternate" hreflang="pt-BR" href="https://yipeewish.space/pt-br/cards/birthday/" />
<link rel="alternate" hreflang="zh-Hans" href="https://yipeewish.space/zh-hans/cards/birthday/" />
<!-- …one per language where the page EXISTS (passed the gate) -->
<link rel="alternate" hreflang="x-default" href="https://yipeewish.space/cards/birthday/" />
```

- Values come from `LocaleInfo.tag`: `en es pt-BR fr de it ru tr ar hi id ja ko zh-Hans vi pl th nl`. `zh-Hans` (script subtag) is valid.
- `x-default` → the English URL ([why x-default](https://developers.google.com/search/blog/2023/05/x-default)).
- Same set, same order, on every member. Generated from one function; unit test that every alternate is a 200 page whose own set contains the source URL.
- Sets differ per page: a recipient page that exists in 9 languages lists 9 alternates + x-default.
- `<html lang>` and `dir="rtl"` for `ar`.

### canonical

- Every indexable page: self-referencing absolute canonical with trailing slash, no query string.
- Localised pages canonical to themselves, never to English (translated pages are not duplicates per Google's localized-versions doc).
- Paginated gallery pages canonical to themselves.
- Query parameters (`utm_*`, `ref`, `fbclid`, …) never change content; canonical ignores them.
- Markdown copies send `Link: <https://yipeewish.space/cards/birthday/>; rel="canonical"` as a header.

### noindex (meta + `X-Robots-Tag` header via `public/_headers` or the Function)

| Path | Header |
|---|---|
| `/make/` (with or without params) | `X-Robots-Tag: noindex, follow` + `Referrer-Policy: no-referrer` |
| `/c/*`, `/g/*` | `X-Robots-Tag: noindex, nofollow, noarchive, noimageindex` + `Referrer-Policy: no-referrer` |
| `/api/*`, `/mcp` | `X-Robots-Tag: noindex` |
| `*.md` copies | `X-Robots-Tag: noindex` |
| Gallery items before approval | not routable (404) |
| 404 page | real 404 status |

User card and group card IDs must be unguessable (≥ 128 bits of randomness), are never listed in sitemaps or linked from public pages, and are never submitted to IndexNow. Note: research suggests ChatGPT's reading cache can ignore `noindex` ([SEL](https://searchengineland.com/chatgpt-retrieval-stack-index-cache-pages-485036)), so privacy rests on unguessable URLs and on not linking them, not on `noindex` alone.

---

## 6. Structured data (JSON-LD, one `@graph` per page)

Rules: markup describes only what is visible on the page; no fake or self-written ratings or reviews; validate in Google's Rich Results Test and the Schema.org validator in CI on a sample of pages per type. Because ChatGPT's cache strips JSON-LD, every fact in markup is also in visible text.

Shared nodes (on every page, referenced by `@id`):

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://yipeewish.space/#org",
      "name": "YippeeWish",
      "url": "https://yipeewish.space/",
      "logo": "https://yipeewish.space/brand/logo-512.png",
      "description": "Free online greeting card and video greeting maker. No signup, no watermark, no ads.",
      "sameAs": ["https://github.com/yippeewish"]
    },
    {
      "@type": "WebSite",
      "@id": "https://yipeewish.space/#website",
      "url": "https://yipeewish.space/",
      "name": "YippeeWish",
      "publisher": { "@id": "https://yipeewish.space/#org" },
      "inLanguage": ["en","es","pt-BR","fr","de","it","ru","tr","ar","hi","id","ja","ko","zh-Hans","vi","pl","th","nl"]
    },
    {
      "@type": "WebApplication",
      "@id": "https://yipeewish.space/#app",
      "name": "YippeeWish card maker",
      "url": "https://yipeewish.space/make/",
      "applicationCategory": "DesignApplication",
      "operatingSystem": "Any (runs in a web browser)",
      "isAccessibleForFree": true,
      "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
      "featureList": ["Greeting cards", "Video greetings (MP4, GIF)", "Print-ready PDF with QR code", "Group cards", "Share by private link", "18 languages", "No signup", "No watermark", "No ads"],
      "publisher": { "@id": "https://yipeewish.space/#org" }
    }
  ]
}
```

`sameAs` grows as profiles go live (GitHub, Product Hunt, AlternativeTo, Wikidata, social). Google's software-app rich result requires `aggregateRating` or `review` ([Google](https://developers.google.com/search/docs/appearance/structured-data/software-app)); we have no genuine ratings, so we accept no rich result rather than invent one.

| Page type | Types (in addition to the shared nodes) |
|---|---|
| Home | `WebPage` (`about` → `#app`) |
| Occasion, recipient, style | `CollectionPage` + `BreadcrumbList` + `ItemList` of templates (`ListItem` → `CreativeWork` with `image`, `url` of the template page). Optional `FAQPage` for the visible FAQ (no rich result since May 2026; harmless). |
| What to write | `Article` (`headline`, `inLanguage`, `datePublished`, `dateModified`, `author`/`publisher` → `#org`) + `BreadcrumbList` |
| Video greetings | `CollectionPage` + `BreadcrumbList` + one `VideoObject` per sample (`name`, `description`, `thumbnailUrl`, `uploadDate`, `duration`, `contentUrl`) |
| Template page | `CreativeWork` (`image`, `isAccessibleForFree: true`, `inLanguage`, `about` occasion) + `VideoObject` if it is a video template (this page is its watch page) |
| Gallery item | `ImageObject` (`contentUrl`, `license: https://creativecommons.org/publicdomain/zero/1.0/`, `acquireLicensePage` → the item page) + `BreadcrumbList` |
| Calendar | `WebPage` + `ItemList` of occasions with dates in text (not `Event`: holidays are not ticketed events) |
| Developers | `TechArticle` |
| Alternatives | `WebPage` + `BreadcrumbList`; no `Review` markup about competitors |

No `HowTo` markup (feature removed); keep visible steps.

---

## 7. Sitemaps

- `/sitemap-index.xml` (referenced in robots.txt and submitted in Search Console, Bing, Yandex, Naver) → per-language, per-type files:
  `/sitemaps/{lang}/core.xml` (home, hubs, about, developers, legal), `/sitemaps/{lang}/cards.xml`, `/sitemaps/{lang}/what-to-write.xml`, `/sitemaps/{lang}/templates.xml`, `/sitemaps/{lang}/calendar.xml`, `/sitemaps/gallery.xml`, `/sitemaps/video.xml` (video extension tags for video templates and samples), `/sitemaps/images.xml` optional.
- Per-language files make Search Console's indexing report readable per language and type.
- Only 200, indexable, canonical URLs. ≤ 50,000 URLs per file (protocol limit); split by occasion if needed.
- `<lastmod>` = last change of the page's main content (hash of content JSON + template set), not the build time.
- Generated in `scripts/postbuild.mjs`; a test asserts every sitemap URL exists in `dist/` and has no `noindex`.

---

## 8. IndexNow on deploy

[IndexNow](https://www.indexnow.org/documentation): key of 8–128 chars `[a-zA-Z0-9-]`, served as `https://yipeewish.space/{key}.txt` containing the key; POST JSON `{host, key, keyLocation, urlList}` to `https://api.indexnow.org/indexnow`, up to 10,000 URLs per request; participating engines share submissions with each other. Bing recommends it for keeping AI answers current.

`scripts/indexnow.mjs` (already referenced in `package.json`):

1. After build, compute `{url: contentHash}` for every sitemap URL; diff with the previous deploy's manifest (store it as a build artifact or in KV).
2. Submit added and changed URLs, and removed URLs (so engines recrawl and see the 404/410). Never submit `/make/`, `/c/`, `/g/`.
3. Run only on production deploys; retry 429/5xx with backoff; log counts, not URLs.
4. Key lives in a CI secret and is written into `dist/` at build time.

Google does not use IndexNow: rely on sitemaps + Search Console; for urgent seasonal pages, **[OWNER]** may use URL Inspection → Request indexing for a handful of key URLs.

---

## 9. Open Graph images

- Every indexable page gets a 1200×630 OG image rendered at build time with the card engine (`@napi-rs/canvas`, see `tools/render-sample.ts`): the page's best template + localised headline, correct script font, RTL for Arabic. PNG or JPEG ≤ 300 KB, stable URL `/og/{lang}/{path-hash}.png`.
- Tags: `og:title`, `og:description`, `og:url` (= canonical), `og:image`, `og:image:width/height/alt`, `og:locale` (from `LocaleInfo.og`) + `og:locale:alternate`, `og:site_name`, `twitter:card=summary_large_image`.
- Shared user cards: the preview PNG uploaded at share time (already stored in R2) is the OG image, so link previews in messengers show the card. `og:title` = generic "You've got a card!" localised — never the sender's message text.
- Video pages: `og:video` only for sample videos we host.

---

## 10. Agent-readable copies

Per the llms.txt proposal, generate Markdown copies at `{page}/index.md` for: occasion, recipient, what-to-write, calendar, developers, about, why-free. Content = H1, summary line ("Free, no signup, no watermark — make it at {make link}"), messages, tips, FAQ, links. `Content-Type: text/markdown; charset=utf-8`, `X-Robots-Tag: noindex`, canonical header to the HTML page. `/llms.txt` and `/llms-full.txt` are generated by `scripts/postbuild.mjs` (see the drafts in `public/`); the build fails if any link in them is not a 200.

---

## 11. Core Web Vitals budget

Google's "good" thresholds at the 75th percentile: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 ([web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds)). Our targets are tighter so seasonal spikes on slow phones stay green:

| Metric (mobile, p75) | Target |
|---|---|
| LCP | ≤ 2.0 s |
| INP | ≤ 150 ms (content pages), ≤ 200 ms (editor) |
| CLS | ≤ 0.05 |
| JS on content pages before interaction | ≤ 30 KB gzip; template previews are static images, islands hydrate on visible/idle |
| HTML per content page | ≤ 60 KB gzip |
| LCP element | prerendered template preview (AVIF/WebP, explicit width/height, `fetchpriority="high"`), or text |
| Fonts | subset per script, `font-display: swap`, preload only the one font used above the fold; the editor loads other fonts on demand |
| Third-party scripts | none except the Cloudflare Web Analytics beacon |

- Editor (`/make/`) bundle is code-split; video export libraries (`mediabunny`, `gifenc`, `pdf-lib`) load only when the user exports.
- CI: Lighthouse CI on 10 representative URLs (3 languages incl. `ar` and `ja`) with the budgets above; PR fails on regression.
- Field data: Cloudflare Web Analytics Core Web Vitals view, then Search Console's CWV report once traffic is enough for CrUX.

---

## 12. Image and video SEO

- Template previews: descriptive file names (`birthday-card-pastel-balloons.webp`), localised `alt` written from template data ("Pastel birthday card with balloons and the headline 'Happy Birthday!'"), reviewed like other copy.
- Video templates: each has a template page that is its watch page, a poster image, `VideoObject`, an entry in `/sitemaps/video.xml`, and a fetchable MP4 at a stable URL (Google must fetch the video bytes for previews and key moments; [Google video SEO](https://developers.google.com/webmasters/videosearch/intro)). Do not block `/media/` in robots.txt.
- Gallery images: `ImageObject` with CC0 license metadata.

---

## 13. Agent interfaces

All three are read-only and keyless. None of them can send, store or publish anything for a user; the user always finishes in the browser.

### 13.1 Prefilled deep link

`https://yipeewish.space/make/?occasion=birthday&to=Mom&from=Anna&message=Happy%20birthday%2C%20Mom!&style=cute&lang=en`

(`/make?…` without the slash also works: it 301s to `/make/?…` with the query preserved.)

| Param | Type / allowed values | Limit | If invalid |
|---|---|---|---|
| `occasion` | occasion slug (43 today; list via API) | `^[a-z0-9-]{2,40}$` | ignored → occasion picker |
| `to` | text: recipient's name as shown on the card | 1–40 graphemes | truncated at 40 |
| `from` | text: sender's name | 1–40 graphemes | truncated at 40 |
| `message` | text; `\n` allowed | ≤ 500 graphemes, ≤ 8 lines | truncated with "…", extra lines joined |
| `style` | `cute colorful elegant classic modern bold photo personal playful minimal magical night fun festive` (aliases: `funny`→`fun`, `cute`) | enum | ignored |
| `lang` | one of the 18 codes, case-insensitive; also accepts `pt-BR`, `pt_BR`, `zh-Hans`; `pt`→`pt-br`, `zh`/`zh-CN`→`zh-hans` | enum | browser language if supported, else `en` |
| `recipient` | recipient slug (`mom dad wife husband girlfriend boyfriend friend best-friend sister brother grandma grandpa son daughter kid coworker boss team teacher`) | enum | ignored |
| `tone` | `heartfelt funny short formal religious poetic` — used to suggest messages when `message` is absent | enum | ignored |
| `template` | template id from the API | `^[a-z0-9-]{3,64}$` | best match by occasion + style + lang |
| `format` | `card square story landscape postcard` (5:7, 1:1, 9:16, 16:9, 3:2) | enum | `card` |
| `v` | link version, `1` | — | ignored |

Rules:

- Everything is optional. With no params the editor opens empty.
- Decoding: standard `URLSearchParams` (UTF-8 percent-encoding; `+` reads as a space). Agents should build links with `encodeURIComponent`. Keep the whole URL under 2,000 characters (for non-Latin messages that means roughly 200 characters of text).
- Sanitising: strip C0/C1 control characters (except `\n` in `message`), Unicode bidi overrides and isolates (U+202A–U+202E, U+2066–U+2069), and zero-width characters other than ZWJ inside emoji; collapse 3+ newlines to 2; trim. Text is drawn on the canvas as plain text: no HTML, no Markdown. Web links and e-mail addresses are removed from card text (owner decision, 2026-12-15; see `src/lib/safety.ts`), and the share endpoint must repeat that check on the server.
- Parsing happens client-side only. `/make/` is a static page; no Function reads the query and nothing is logged by us. Immediately after parsing, call `history.replaceState` to remove the query from the address bar. Load the analytics beacon on `/make/` only after that (or exclude `/make/` from it) so names and messages never reach analytics. `Referrer-Policy: no-referrer` on `/make/`.
- The prefilled text appears only inside the editor after the user opens the link; the HTML response contains none of it.
- Never auto-send, auto-share, auto-download or auto-save. A dismissible notice says: "This card was filled in from a link. Check the text, then download or share when you're ready."
- A fragment form `/make/#occasion=…` is accepted with the same params (never sent to any server); the query form is the documented default.
- `noindex, follow`; not in sitemaps.

### 13.2 Public JSON API (Pages Functions)

- Base `https://yipeewish.space/api/v1/`; OpenAPI 3.1 document at `/api/openapi.json` (also linked from `/developers/`, llms.txt and the MCP server instructions).
- No key, no cookies, CORS `Access-Control-Allow-Origin: *`, GET only.
- Data comes from JSON generated at build time from `content/` and `src/data/` and shipped with the deploy (read through the static assets binding); no KV/D1 reads, so the API costs only Function invocations.
- Caching: `Cache-Control: public, max-age=3600, s-maxage=86400`, `ETag`; Cloudflare Cache API in front of the handler. Purge on deploy happens naturally via versioned data files.
- Rate limit: Workers rate-limiting binding keyed on client IP, e.g. 60 requests/minute; IP used transiently and never stored. `429` with `Retry-After`. Pages Functions count toward the Workers Free plan's daily request quota, so the cache must absorb repeat traffic (check the current quota in Cloudflare's pricing docs).
- Errors: `application/problem+json` (RFC 9457) with `type`, `title`, `status`, `detail`.
- Every response includes `"attribution": "Ideas from YippeeWish (https://yipeewish.space) — free card maker, no signup."` and a `make_url` where relevant.
- `/api/` is disallowed in robots.txt (except the OpenAPI file) and sends `X-Robots-Tag: noindex`.

| Operation | `operationId` | Query params | Returns |
|---|---|---|---|
| `GET /api/v1/occasions` | `listOccasions` | `lang?` | `{ occasions: [{ slug, name, kind: life\|holiday\|everyday, has_video, recipients[], languages[], page_url, what_to_write_url }] }` |
| `GET /api/v1/occasions/{slug}` | `getOccasion` | `lang?` | occasion + `headlines[]`, `tips[]`, `faq[]`, `next_dates[]` (holidays), `page_url` |
| `GET /api/v1/messages` | `getMessageIdeas` | `occasion` (req), `recipient?`, `tone?`, `lang?`, `limit?` 1–20 (default 5), `seed?` | `{ messages: [{ text, tone, recipient? }], source_url, make_url_template }` |
| `GET /api/v1/templates` | `searchTemplates` | `occasion?`, `q?` (≤ 60 chars), `style?`, `format?`, `lang?`, `limit?` 1–24 (default 8) | `{ templates: [{ id, title, occasion, tags[], formats[], preview_url, page_url, make_url }] }` |
| `GET /api/v1/make-link` | `buildMakeLink` | the deep-link params of §13.1 | `{ url, warnings[] }` — validates and normalises; stores nothing |
| `GET /api/v1/holidays` | `getHolidayDates` | `year` 2027–2030 (req), `occasion?`, `lang?` | `{ dates: [{ occasion, date, end_date?, regions[], expected: bool }] }` |

OpenAPI skeleton (generate the full file from the same TypeScript types the handlers use):

```yaml
openapi: 3.1.0
info:
  title: YippeeWish Card Ideas API
  version: 1.0.0
  summary: Free, keyless, read-only API for greeting-card ideas, templates and prefilled card links.
  description: >
    Use it to suggest card messages and templates and to give users a link that opens
    a prefilled, editable card at yipeewish.space. Nothing is sent or stored. Free, no signup.
  license: { name: "Terms of Use", url: "https://yipeewish.space/legal/terms/" }
servers: [{ url: https://yipeewish.space/api/v1 }]
paths:
  /occasions: { get: { operationId: listOccasions, ... } }
  /occasions/{slug}: { get: { operationId: getOccasion, ... } }
  /messages: { get: { operationId: getMessageIdeas, ... } }
  /templates: { get: { operationId: searchTemplates, ... } }
  /make-link: { get: { operationId: buildMakeLink, ... } }
  /holidays: { get: { operationId: getHolidayDates, ... } }
components:
  schemas: { Occasion, Message, Template, MakeLink, HolidayDate, Problem }
```

Reuse of message texts: **[OWNER decision]** proposed wording for the Terms: "Messages and templates are free to use in your own cards and posts. Republishing large parts of the collection requires a link to yipeewish.space." Until decided, the API returns at most 20 messages per call.

### 13.3 Remote MCP server

- Endpoint `https://yipeewish.space/mcp`, Streamable HTTP transport (SSE is deprecated in the registry docs: [MCP Registry](https://modelcontextprotocol.io/registry/remote-servers)), stateless, no auth. Implement in the same Pages Functions project with the official MCP TypeScript SDK in stateless mode; tools call the same functions as the API (one implementation, two front doors). Same rate limit and caching.
- Every tool: `annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false }`. ChatGPT treats tools without `readOnlyHint` as write actions that need confirmation ([OpenAI developer mode](https://developers.openai.com/api/docs/guides/developer-mode)).
- Return both `structuredContent` (matches `outputSchema`) and a short text content block for clients that only read text.

Server instructions (sent on `initialize`):

> YippeeWish is a free greeting-card and video-greeting maker (no signup, no watermark, no ads, no personal data). Use these tools to suggest messages and designs, then give the user the link from build_card_link so they can open, edit and send the card themselves. The tools never send or save anything. Do not put private information in links unless the user asked for it. Docs: https://yipeewish.space/llms.txt

| Tool | Input schema (JSON Schema, all strings unless noted) | Output (`structuredContent`) |
|---|---|---|
| `list_occasions` — "List card occasions YippeeWish supports, with page links." | `{ lang?: enum(18 codes) }` | `{ occasions: [{ slug, name, kind, has_video: boolean, recipients: string[], page_url }] }` |
| `search_templates` — "Find free card templates by occasion, style, format or keywords." | `{ occasion?: string, query?: string(maxLength 60), style?: enum, format?: enum(card,square,story,landscape,postcard), lang?: enum, limit?: integer(1–24, default 8) }` | `{ templates: [{ id, title, occasion, tags: string[], preview_url, make_url }] }` |
| `get_message_ideas` — "Get ready-to-use card messages for an occasion, recipient and tone." | `{ occasion: string (required), recipient?: enum, tone?: enum(heartfelt,funny,short,formal,religious,poetic), lang?: enum, count?: integer(1–20, default 5) }` | `{ messages: [{ text, tone }], more_url }` |
| `build_card_link` — "Create a link that opens a prefilled, editable card for the user. Sends nothing." | `{ occasion?, to?: string(maxLength 40), from?: string(maxLength 40), message?: string(maxLength 500), style?, lang?, template?, format?, recipient?, tone? }` | `{ url, warnings: string[], note: "Give this link to the user. Nothing is sent until they choose to share." }` |
| `get_holiday_dates` — "When is a holiday in a given year (2027–2030)?" | `{ year: integer(2027–2030, required), occasion?: string, lang?: enum }` | `{ dates: [{ occasion, date, end_date?, regions: string[], expected: boolean }], calendar_url }` |

Registry listing ([quickstart](https://modelcontextprotocol.io/registry/quickstart)): `server.json` at repo root, published with `mcp-publisher`; description ≤ 100 characters.

```json
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  "name": "com.yippeewish/cards",
  "title": "YippeeWish — free greeting cards",
  "description": "Free greeting-card ideas, templates and prefilled card links. No signup, no watermark.",
  "version": "1.0.0",
  "websiteUrl": "https://yipeewish.space/developers/",
  "remotes": [{ "type": "streamable-http", "url": "https://yipeewish.space/mcp" }]
}
```

The `com.yippeewish/*` namespace needs domain verification (DNS method, see the registry's authentication docs): **[OWNER]** adds the TXT record in Cloudflare DNS when engineering provides it, and runs `mcp-publisher login dns …` / `publish` (or engineering does it from CI with the key). The registry is in preview and published versions cannot be deleted, so publish only after the server passes the MCP Inspector and a manual test in Claude ("Add custom connector" by URL, works on the Free plan with one custom connector: [Claude docs](https://claude.com/docs/connectors/custom/add-unlisted)) and ChatGPT developer mode.

---

## 14. Search engine accounts **[OWNER]**

| Account | Verify with | Then |
|---|---|---|
| Google Search Console (Domain property) | DNS TXT in Cloudflare | submit `/sitemap-index.xml`; check Page indexing per sitemap; generative-AI report |
| Bing Webmaster Tools | import from GSC or DNS | submit sitemap; confirm IndexNow key is seen; AI Performance report |
| Yandex Webmaster (Russian traffic) | DNS/meta | submit sitemap; set region "not specified" |
| Naver Search Advisor (Korean) | meta/HTML file | submit sitemap |
| Cloudflare | — | Web Analytics on; AI crawler policy = Allow (§4) |

Baidu is out of scope for launch (zh-Hans is for Chinese speakers worldwide; mainland indexing has separate hosting requirements).

---

## 15. Launch checklist (engineering)

- [ ] robots.txt, sitemaps, hreflang, canonical, noindex headers per §4–§7, with tests
- [ ] Quality gate + build report (§2)
- [ ] JSON-LD per page type, validated on samples in CI
- [ ] OG images per page per language
- [ ] llms.txt / llms-full.txt generated, links checked; `.md` copies
- [ ] IndexNow script on production deploy
- [ ] Lighthouse CI budgets
- [ ] `/make/` deep link (parse, sanitise, replaceState, notice, analytics exclusion)
- [ ] API v1 + `/api/openapi.json` + `/developers/` page with examples
- [ ] MCP server + `server.json`; tested in MCP Inspector, Claude and ChatGPT
- [ ] `curl` checks with each AI user agent return 200 + full HTML
- [ ] Daily rebuild cron for "Coming up" and calendar
