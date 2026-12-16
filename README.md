# YippeeWish

The free greeting card and video greeting maker. No signup, no watermark, no paywall. Make a card in the browser, then download it (PNG, print-ready PDF, MP4, GIF) or send it by a private link.

Status: early build. The studio in `preview/` builds alongside the Astro pages. Card sharing uses a Cloudflare Worker and private R2 storage; see [sharing setup and tests](docs/SHARING.md).

## Stack

- **Site:** Astro, fully pre-rendered (SSG), 18 languages, SEO-first. See `docs/SEO_GEO.md`.
- **Card engine:** our own deterministic Canvas 2D renderer in `src/engine/` (seamless loops, particles, fonts, music). The same code draws the editor, the recipient page and video exports.
- **Hosting:** Cloudflare Pages (+ R2, D1, KV on the free tier).

## Getting started

```bash
npm install
cp .env.example .env    # set PUBLIC_SITE_URL if the domain differs
npm run dev             # site
npm run build           # static build into dist/, then fills in the site domain
```

## Domain

The public domain is one setting, `PUBLIC_SITE_URL` (default in `src/config/site.ts`). Static text files and Markdown use `{{SITE_URL}}` / `{{SITE_HOST}}`, which `scripts/postbuild.mjs` fills in after the build.

## Safety

Cards carry no links and no outside QR codes; the only QR code is ours, pointing to the card. Photos with QR codes are refused in the browser. See `src/lib/safety.ts` and `content/en/legal/`.

## Docs

- `docs/DESIGN.md`: design system
- `docs/SEO_GEO.md`: SEO, AI-assistant visibility, API and MCP plan
- `docs/GROWTH.md`: growth plan
- `docs/CONTENT_SCHEMA.md`: content format
- `docs/LICENSES.md`: license register for every bundled asset

## License

Code: all rights reserved (UNLICENSED). Bundled assets keep their own licenses, listed in `docs/LICENSES.md`.

## Deploy (Cloudflare Workers, static assets)

The site deploys as a Worker named `yipeewish` that serves `./dist` and the card-sharing API (see `wrangler.jsonc`). Set up the private R2 bucket and expiry rules in [the sharing guide](docs/SHARING.md) before deploying.

- Build command: `npm run build` (Astro, then the card studio from `preview/` as the home page, then `{{SITE_URL}}` filled in).
- Deploy command: `npx wrangler deploy`.
- Root directory: `/`. Production branch: `main`. Every push to `main` builds and deploys.
- Optional build variable: `PUBLIC_SITE_URL` (default `https://yipeewish.space`).
- The admin preview in `preview/admin.*` is never deployed: it has no sign-in yet.
- Static assets limit: 20,000 files per deploy and 25 MiB per file. The current build is about 1,100 files.

## Sitemap and IndexNow

- `scripts/sitemap.mjs` runs at the end of `npm run build`. It writes `dist/sitemap.xml` from the pages that were actually built (skipping `404.html` and any `noindex` page, so user cards never appear) and `dist/robots.txt` pointing to it.
- Sitemap address for Google Search Console and Bing Webmaster Tools: `https://yipeewish.space/sitemap.xml`.
- IndexNow: the key file is `public/<key>.txt`. The Workers Builds deploy command is `npm run deploy:ci`, which runs `wrangler deploy` and then `scripts/indexnow.mjs` to tell Bing, Yandex and the other IndexNow engines about the pages. It runs only for `main` and never fails a deploy.
