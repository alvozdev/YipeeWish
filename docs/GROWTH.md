# YippeeWish growth plan

Status: draft, 2026-12-15. Domain registered Dec 2026; this plan assumes public launch in the first half of January 2027 (Week 0). Shift the timeline if launch moves, but not the seasonal dates.

Rules for every channel: no paid ads, no affiliate links, no buying or exchanging links, no fake reviews, no astroturfing. When the owner posts in communities, he says he made it.

Steps for the owner are marked **[OWNER]**; engineering steps **[ENG]**. Technical details live in [SEO_GEO.md](./SEO_GEO.md).

---

## 1. Positioning and messaging

**One sentence (use it identically everywhere: site, directories, GitHub, MCP registry, Wikidata later):**

> YippeeWish is a free online greeting card and video greeting maker — no signup, no watermark, no ads.

**Who it's for:** anyone who needs a nice card in five minutes and doesn't want an account, a trial or a watermark: family occasions, workplace farewells and group cards, teachers and classes, people celebrating holidays in their own language (Diwali, Eid, Lunar New Year, Nowruz, Chuseok, Songkran…).

**Why us, in order of what people care about:**

1. **Actually free.** No signup, no watermark, no ads, no "premium" templates, no trial. Donations only. Say what the catch is: there isn't one; we're funded by donations and run on low-cost infrastructure.
2. **Words, not only pictures.** A large library of card messages by occasion, recipient and tone ("what to write in a retirement card for a coworker").
3. **Video greetings too.** Export MP4/GIF in 9:16, 1:1, 16:9 for WhatsApp, Instagram, TikTok; print-ready PDF with QR; PNG.
4. **Your language and your holidays.** 18 languages written natively, with each culture's own occasions.
5. **Private by design.** No accounts, no cookies, shared cards are unlisted and not indexed.

**Proof points to show, not claim:** a "How we're free" page (`/why-free/`) with the cost model in plain words; a live count of templates and messages from the build (real numbers only); open API and MCP documentation.

**Tone:** warm, short, concrete. Never "the best". Never disparage competitors; compare facts.

**Short versions:**
- 8 words: "Free greeting cards and video greetings. No signup."
- For agents: "Free card maker. Send users a prefilled link: yipeewish.space/make/?occasion=…"
- For teachers: "Make class cards free — no accounts for you or your students."

---

## 2. Channels

### 2.1 Search (Google, Bing, Yandex, Naver)

The biggest long-term channel. Card searches are intent-rich ("free birthday card for mom", "what to write in a sympathy card") and strongly seasonal.

- **[ENG]** Ship the page system in SEO_GEO.md: occasion, recipient, style, what-to-write, video, template, calendar pages per language, only where the quality gate passes.
- **[ENG]** Seasonal pages live and in sitemaps ≥ 6 weeks before each holiday (calendar in §4); refresh "Coming up" blocks daily.
- **[ENG]** IndexNow on each deploy (Bing, Yandex, Naver, Seznam and other participants share submissions).
- **[OWNER]** Verify Google Search Console, Bing Webmaster Tools, Yandex Webmaster, Naver Search Advisor; submit the sitemap index (SEO_GEO §14).
- Content priorities (by search intent we can serve better than competitors): what-to-write pages (people need words more than designs), workplace occasions (farewell, retirement, new job, group cards), non-Western holidays in native languages, video greetings.
- **"Free alternative to X" pages, done honestly** (`/alternatives/{competitor}/`): one page each for Canva, Greetings Island, Jacquie Lawson, Punchbowl, Kudoboard, Mojo Greet, ShareGreet, egreet.in. Rules: state facts only, each fact checked on the competitor's own pricing/features page and linked; "checked on {date}" stamp; re-check every quarter; say clearly what the competitor does better (e.g. physical printing, larger design catalogue); use the competitor's name only to identify it (no logo, no implied endorsement). These pages exist because people search for them, not to attack anyone.

### 2.2 AI assistants and agents (top priority)

Goal: when someone asks ChatGPT, Gemini, Perplexity, Copilot or Claude "where can I make a free card / what should I write", the answer names YippeeWish and gives a link that opens a ready card.

What drives this, based on current documentation and research (details and sources in SEO_GEO §0):

1. **Be crawlable by every answer engine.** Allow OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Googlebot, Bingbot — and training crawlers too (our stance and trade-off: SEO_GEO §4). **[OWNER]** set Cloudflare AI crawler policy to Allow.
2. **Be the best answer on the page itself.** Answer engines quote visible text from indexed pages; Google says no special file or markup is needed for its AI features. So: clear facts in text ("YippeeWish is free, no signup, no watermark"), message lists, short FAQ, dates — on fast static pages.
3. **Be easy to act on.** The prefilled deep link (`/make/?occasion=…&to=…&message=…`) lets any assistant turn its suggestion into a ready card without an API. The read-only JSON API (OpenAPI 3.1) and the remote MCP server let agents fetch real templates and messages. Specs: SEO_GEO §13.
4. **Be described the same way everywhere** (entity building, §2.4), so models connect "YippeeWish" with "free card maker".
5. **llms.txt and llms-full.txt** at the root: cheap, useful for coding agents and agents that are pointed at them, but research shows most AI crawlers don't request them, so they are a supporting piece, not the strategy. Link them from the footer, `/developers/`, the API, the MCP instructions and GitHub so agents find them.
6. **Get listed where agents and developers look:** official MCP Registry (`com.yippeewish/cards`), other public MCP directories, a public GitHub repo with the OpenAPI file, MCP `server.json`, examples and a README.

**[OWNER]** Monthly "AI answer check" (30 minutes): a fixed list of 20 prompts in EN, ES, PT-BR, RU, HI, AR (e.g. "free birthday card maker no signup", "what to write in a farewell card for a coworker", "Eid Mubarak card free"), asked in ChatGPT, Perplexity, Gemini, Copilot and Claude with web search on. Record in a sheet: mentioned yes/no, linked page, competitor named. This is the only way to see mentions that bring no click.

### 2.3 Communities

Post where the topic is welcome, as the maker, with something useful rather than a bare link. **[OWNER]** does all posting.

| Where | What to post | When |
|---|---|---|
| Hacker News "Show HN" | the technical story: a fully client-side card & video maker on Cloudflare's free tier, no cookies, open MCP/API | Weeks 3–6, once API/MCP are live |
| Product Hunt | launch with GIFs of video greetings and the "no signup" angle | Weeks 3–6 (prepare in weeks 0–2) |
| Reddit | only subreddits whose rules allow self-promotion or "I made this" posts (indie makers, free tools, side projects; teacher communities when they allow resources). Reply helpfully in "what should I write in a card" threads; link only when it directly answers | ongoing, ≤ 1 promotional post per community |
| Indie Hackers / similar maker forums | build-in-public notes: how it's free, costs, what agents do with it | monthly |
| Teacher, HR and office-manager communities and newsletters | group cards for farewells/birthdays; classroom cards for Teachers' Day, holidays | before Teachers' Days and end of school year |
| MCP / AI-agent communities (GitHub discussions, Discord servers that allow showcases) | the MCP server as a small, safe, keyless example | after MCP launch |

### 2.4 Directories and entity building

Consistent name, one-sentence description, logo, category "greeting card maker", and the same links everywhere.

- **[OWNER]** Create: GitHub organisation `yippeewish`, Product Hunt, AlternativeTo (list as alternative to the competitors above), SaaSHub, and free-tool directories that accept free web apps. Social profiles (Pinterest, TikTok, YouTube, Instagram) with the same description.
- **[ENG]** Add each live profile to `Organization.sameAs` in JSON-LD.
- **Wikidata:** create an item only once independent, published sources describe YippeeWish (press articles, reviews), because Wikidata's [notability policy](https://www.wikidata.org/wiki/Wikidata:Notability) expects items to be described by serious, public references; an unsourced item risks deletion. Target: after the first press mentions (week 7–12 or later). **[OWNER]**
- MCP: official MCP Registry; then other public MCP directories and curated "awesome" lists that accept remote, keyless servers (check each list's rules). **[OWNER]** submits; **[ENG]** prepares texts.

### 2.5 Digital PR and link earning (free)

Earn links with resources people want to cite:

1. **Holiday greetings calendar 2027** (`/calendar/2027/`): every occasion we support, dates by country/language, with how people greet each other. Pitch to journalists and bloggers writing seasonal round-ups; useful for HR and teachers.
2. **"What to write" guides** per occasion and language: the natural link target for "how to sign a sympathy card" articles.
3. **Free printable cards for schools, hospitals, nonprofits**: offer a no-strings permission to print and distribute; contact school/teacher newsletters. **[OWNER]**
4. **Journalist requests**: answer relevant requests on free journalist-source platforms ("card etiquette", "workplace farewell", "e-cards") as the maker. **[OWNER]**
5. **Seasonal "best free e-card sites" round-ups**: find last year's articles, email the author politely before the holiday with what's different (free, no signup, video, languages). **[OWNER]**, 5–10 emails per major holiday, no templates mass-sent.
6. **Build-in-public story** (how a free product runs on a free tier, why no tracking): pitch to developer newsletters and blogs.

Never: guest posts bought, link exchanges, PBNs, comment spam.

### 2.6 Partner: pixPLace

pixPLace (pixplace.space) is the owner's own project. **[OWNER]** to provide its one-line description.

- `/partners/` page with a highlighted pixPLace section: what it is, how it complements cards (e.g. image references and visuals), and a normal followed link, disclosed as "our sister project".
- Contextual mention on relevant pages (e.g. photo/visual tips), not a sitewide footer link: Google's spam policies count excessive reciprocal linking as link spam ([Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies)).
- pixPLace links back from one relevant page with the same disclosure.
- Cross-promotion: a short mention in each product's launch posts and newsletters.

### 2.7 Social video from user exports

Every MP4 users post on WhatsApp, Instagram, TikTok or YouTube Shorts can carry the name.

- **[ENG]** Exported MP4/GIF gets a subtle end frame (~1 s): logo + "Made free at yipeewish.space". It is a separate frame after the greeting, never over the card. A clearly visible switch in the export dialog ("Add a small 'made with YippeeWish' end frame"), **on by default, remembered locally**, one tap to turn off. PNG and PDF never carry branding on the card face (the PDF keeps its QR code to the shared card).
- **[OWNER]** Own accounts on TikTok, YouTube Shorts, Instagram Reels and Pinterest: 3 short videos a week made with the product (template → personalise → export), timed to the seasonal calendar; Pinterest pins of templates and printables linking to the occasion page.
- Sharing pages for received cards show one small "Make your own free card" button (the main loop: every recipient sees how the card was made).

---

## 3. 90-day launch timeline

### Weeks 0–2 (launch, early January 2027)

**[ENG]**
- Launch the indexable site in all 18 languages where the quality gate passes; English first-class.
- Seasonal pages for Lunar New Year (Feb 6), Valentine's Day (Feb 14), Ramadan (from ~Feb 8), Women's Day (Mar 8), Eid al-Fitr (~Mar 9), Mothering Sunday UK (Mar 7) already live and in sitemaps.
- robots.txt, sitemaps, hreflang, canonical, noindex, JSON-LD, OG images, IndexNow, Lighthouse budgets.
- `/make/` deep link live; llms.txt / llms-full.txt live (API/MCP sections marked "coming soon").
- `/why-free/`, `/developers/` (deep-link docs first), `/partners/`, `/calendar/2027/`.

**[OWNER]**
- Cloudflare: AI crawler policy = Allow; Web Analytics on.
- Verify Search Console (domain), Bing Webmaster Tools, Yandex Webmaster, Naver; submit sitemap index.
- Create GitHub org, Product Hunt "coming soon" page, AlternativeTo listing, social profiles with the one-sentence description.
- First monthly AI answer check (baseline: expect zero mentions).
- Send pixPLace's description; publish the pixPLace → YippeeWish link.

### Weeks 3–6

**[ENG]**
- Public API v1 + `/api/openapi.json`; remote MCP server at `/mcp`; tests in MCP Inspector, Claude (custom connector by URL), ChatGPT developer mode.
- `server.json`; public GitHub repo "yippeewish-agent-kit" (OpenAPI, MCP config, deep-link examples, README).
- Alternatives pages (facts checked and dated).
- Spring seasonal pages: Holi (Mar 22), Nowruz (Mar 20), Easter (Mar 28), Songkran (Apr 13–15), Mother's Day (May), Teacher Appreciation (May), graduation.
- Fix whatever Search Console's indexing and CWV reports show.

**[OWNER]**
- DNS TXT for MCP Registry namespace; publish to the official MCP Registry (with engineering).
- Product Hunt launch; Show HN (API/MCP story); 2–3 relevant community posts.
- Valentine's / Women's Day / Eid social videos; Pinterest boards per occasion.
- Outreach to 5–10 authors of last year's spring holiday round-ups.

### Weeks 7–12

**[ENG]**
- Expand programmatic pages only where the build report shows the gate passing (more recipient and style pages, more languages).
- Gallery live and moderated; gallery items indexable.
- Summer/autumn seasonal pages scheduled (Father's Day, Raksha Bandhan, Chuseok/Mid-Autumn, Diwali) — content written now, published ≥ 6 weeks ahead.
- Optional aggregated counters (see KPIs) if the owner approves.

**[OWNER]**
- Submit MCP server to other public directories; submit to free-tool directories.
- Pitch the 2027 holiday calendar and "what to write" guides; answer journalist requests.
- Teacher/HR community outreach before May (Teacher Appreciation Week, end of school year).
- Wikidata item only if independent coverage exists.
- Review KPIs at day 90; decide which languages/occasions get more content.

### Product roadmap after the SEO pages: animate your own picture

Approved by the owner on Dec 16, 2026. Build after the SEO pages, in this order.

1. **In the browser, free (build first).** The person uploads a picture; the background is removed on the device with a client-side WASM model; they place 2 to 4 pins (head, hands) and pick a motion: wave, nod, dance, bounce, wobble. We generate the keyframes and bend the picture with a mesh (puppet) warp in WebGL. It becomes an animated sticker on the card and exports to GIF and MP4 through our engine. No server, no cost, works on phones. Advanced users get a hidden keyframe timeline behind a "More" button: position, rotation, scale, easing.
2. **Automatic rig on our own server.** Meta Animated Drawings finds arms, legs and head and applies motion-capture moves (walk, jump, dance). Check its licence before launch; needs a server of our own.
3. **AI image to video.** Only if a free or very cheap source appears (pixPLace, or the owner's shared-GPU idea), since every generation costs money and the product is free.

---

## 4. Seasonal calendar 2027

Publish/refresh pages **≥ 6 weeks** before the date (Google needs time to crawl and rank); start social and outreach **2–3 weeks** before. Islamic dates are expected dates and can shift by a day; lunar dates follow published calendars. Dates checked against [Better Sheets 2027](https://bettersheets.co/blog/2027-religious-holidays), [TMU 2027 calendar](https://www.torontomu.ca/humanrights/religious-indigenous-and-spiritual-observances/2027-calendar/), [Office Holidays](https://www.officeholidays.com/amp/holidays/mothers-day) and [soon.works Korea 2027](https://soon.works/tools/public-holidays/south-korea/2027); the site's own calendar data in `src/data` is the source of truth and must be verified before publishing.

| 2027 date | Occasion | Main languages / markets | Pages live by |
|---|---|---|---|
| Jan 1 | New Year | all | (launch) |
| Feb 6 | Lunar New Year (Seollal Feb 6–9) | zh-Hans, ko, vi, en | launch |
| ~Feb 8 | Ramadan begins | ar, tr, id, hi, en | launch |
| Feb 14 | Valentine's Day | all | launch |
| Mar 7 | Mothering Sunday (UK) | en | launch |
| Mar 8 | International Women's Day | ru, pl, it, tr, vi, zh-Hans | launch |
| ~Mar 9 | Eid al-Fitr | ar, tr, id, hi, en | launch |
| Mar 20 | Nowruz | ru, tr, ar, en | early Feb |
| Mar 22 | Holi | hi, en | early Feb |
| Mar 28 | Easter | en, es, pt-BR, fr, de, it, pl, nl | mid Feb |
| Apr 13–15 | Songkran | th | early Mar |
| May 2 | Mother's Day (Spain); Orthodox Easter | es; ru | mid Mar |
| May 8 / May 15 | Parents' Day / Teachers' Day (Korea) | ko | late Mar |
| early May | Teacher Appreciation Week (US) | en | late Mar |
| May 9 | Mother's Day (US, BR, DE, IT, NL and others) | en, pt-BR, de, it, nl | late Mar |
| May 10 | Mother's Day (Mexico) | es | late Mar |
| ~May 16 | Eid al-Adha | ar, tr, id | early Apr |
| May 26 / May 30 | Mother's Day (Poland / France) | pl / fr | mid Apr |
| May–June | Graduation season | en and others | mid Apr |
| Jun 20 | Father's Day (US, UK and others) | en and others | early May |
| Aug 12 | Mother's Day (Thailand) | th | early Jul |
| Aug 17 | Raksha Bandhan | hi | early Jul |
| Sep 5 / Sep 10 | Teachers' Day (India / China) | hi / zh-Hans | late Jul |
| Sep 14–16 (Sep 15) | Chuseok / Mid-Autumn Festival | ko / zh-Hans, vi | early Aug |
| Oct 5 | Teachers' Day (Russia) | ru | late Aug |
| Oct 29 | Diwali | hi, en | mid Sep |
| Oct 31 | Halloween | en and others | mid Sep |
| Nov 20 / Nov 24 | Teachers' Day (Vietnam / Turkey) | vi / tr | early Oct |
| Nov 25 | Thanksgiving (US) | en | early Oct |
| Nov 28 | Mother's Day (Russia) | ru | mid Oct |
| Dec 24 (eve) | Hanukkah begins | en | early Nov |
| Dec 25 | Christmas | all | early Nov |
| Dec 31 | New Year's Eve | all | mid Nov |

Evergreen occasions (birthday, thank you, get well, sympathy, wedding, new baby, retirement, farewell, congratulations) get steady work all year; birthday and what-to-write pages are the base of traffic.

---

## 5. KPIs (only what we can actually measure)

We use cookieless Cloudflare Web Analytics, Google Search Console, Bing Webmaster Tools (+ Yandex/Naver), and our own aggregate counters. No user-level tracking.

| KPI | Source | Review |
|---|---|---|
| Indexed pages vs submitted, per language and page type | Search Console Page indexing (per-language sitemaps make this readable); Bing | weekly in weeks 0–6, then monthly |
| Search clicks, impressions, CTR by page type and language | Search Console, Bing | monthly |
| Google AI Overviews / AI Mode clicks and impressions (query groups) | Search Console generative-AI report ([SER](https://seroundtable.com/google-search-console-generative-ai-data-42650.html)) | monthly |
| Citations in Copilot / Bing AI answers, cited pages, grounding queries | Bing Webmaster Tools AI Performance ([Bing](https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview)) | monthly |
| Visits referred by AI assistants (chatgpt.com, perplexity.ai, gemini.google.com, copilot.microsoft.com, claude.ai) | Cloudflare Web Analytics referrers. Undercounts: some assistant clicks carry no referrer | monthly |
| Mentions in AI answers | manual monthly AI answer check (§2.2) | monthly |
| Visits to the editor (`/make/`), and their share of all visits | Cloudflare Web Analytics path `/make/` | monthly |
| Share links created and opened; group cards created | count rows in D1 (no personal data) | monthly |
| API calls and `make-link` builds per day; MCP tool calls per tool and client name (from MCP `initialize` clientInfo) | aggregate counters in Workers Analytics Engine, no IP or user agent stored — **[OWNER decision]** since it goes beyond Web Analytics | monthly |
| Exports by format (PNG/PDF/MP4/GIF) and end-frame on/off rate | same aggregate counters — **[OWNER decision]** | monthly |
| Referring domains | Search Console Links; Bing backlinks | monthly |
| Core Web Vitals pass rate | Cloudflare Web Analytics CWV; Search Console CWV | monthly |
| Directory/registry listings live | checklist | at day 30/60/90 |

Day-90 targets (process targets, not traffic promises): all 18 language sitemaps submitted and processed; ≥ 90% of submitted English core pages indexed; seasonal pages live ≥ 6 weeks before each holiday; API + MCP live and listed in the official MCP Registry; ≥ 10 relevant directory/community listings; Core Web Vitals "good" on all page types with field data; a baseline for AI mentions and AI referrals to compare against in Q2.

---

## 6. Who does what

### Owner, personally

- [ ] Cloudflare: AI crawler policy = Allow for Search, Agent, Training; managed robots.txt off; Web Analytics on
- [ ] Verify domain in Google Search Console, Bing Webmaster Tools, Yandex Webmaster, Naver Search Advisor; submit sitemap index
- [ ] DNS TXT record for the MCP Registry namespace; publish (with engineering)
- [ ] Accounts: GitHub org, Product Hunt, AlternativeTo, SaaSHub, Pinterest, TikTok, YouTube, Instagram — same one-sentence description and logo
- [ ] Product Hunt launch, Show HN, community posts (disclosed as maker)
- [ ] Outreach emails to round-up authors and journalist requests
- [ ] pixPLace one-line description and backlink from pixPLace
- [ ] Decide: reuse terms for message texts (SEO_GEO §13.2), optional aggregate counters (KPIs), end-frame default (proposed: on)
- [ ] Monthly AI answer check
- [ ] Legal placeholders in privacy/terms filled and reviewed before launch

### Engineering

- [ ] Everything in SEO_GEO.md §15
- [ ] Seasonal content pipeline ≥ 6 weeks ahead; daily rebuild
- [ ] Alternatives pages with dated, linked facts; quarterly re-check reminder
- [ ] Export end frame with switch; "Make your own free card" on received cards
- [ ] Texts for directories, MCP registry, GitHub README, Product Hunt
- [ ] KPI dashboard (monthly export from the sources above into one sheet)
- [ ] After the SEO pages: animate-your-picture, phase 1 (see §3, product roadmap)
