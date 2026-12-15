# Content schema

All page copy lives in `content/<lang>/`. Code never contains user-facing copy
except UI strings in `src/i18n/ui/<lang>.json`.

## `content/<lang>/recipients.json`

```json
{
  "mom": { "name": "Mom", "for": "for Mom" },
  "best-friend": { "name": "Best friend", "for": "for your best friend" }
}
```

Keys: `mom dad wife husband girlfriend boyfriend friend best-friend sister brother
grandma grandpa son daughter kid coworker boss team teacher`.
`for` is the grammatically correct phrase used inside sentences (e.g. Russian
"для мамы", Polish "dla mamy").

## `content/<lang>/occasions/<slug>.json`

```jsonc
{
  "slug": "birthday",
  "name": "Birthday",                       // short noun for menus
  "cardsTitle": "Free Birthday Cards",      // H1 of /cards/birthday/
  "metaTitle": "Free Birthday Cards – Make & Send Online, No Signup", // ≤ 60 chars, no brand (appended automatically)
  "metaDescription": "…",                   // 140–160 chars; must say free + no signup/no watermark
  "videoTitle": "Free Birthday Video Greetings",   // only if the occasion has video: true
  "videoMetaDescription": "…",
  "writeTitle": "What to Write in a Birthday Card",   // H1 of /what-to-write/birthday/
  "writeMetaDescription": "…",
  "headlines": ["Happy Birthday!", "…"],    // 8–12 card headlines, ≤ 28 characters each
  "sublines": ["Wishing you a year full of joy", "…"], // 8–12 card sub-lines, ≤ 60 characters
  "intro": ["…", "…"],                      // 2 paragraphs, 60–100 words each, genuinely useful, unique to this occasion
  "facts": "…",                             // holidays only: 1 paragraph on when/how it is celebrated (dates as "usually…", no exact year)
  "howTo": ["…"],                           // 4–5 steps to make this card in YippeeWish (template → edit → music/animation → send/download)
  "tips": ["…"],                            // 5–7 practical writing tips for this occasion
  "faq": [{ "q": "…", "a": "…" }],          // 4–6 items; the first is always "Is it really free?"-style, tailored to the occasion
  "messages": [{ "t": "…", "tone": "heartfelt" }], // general messages (see counts below)
  "recipients": {
    "mom": {
      "title": "Birthday Cards for Mom",    // H1 of /cards/birthday/mom/
      "metaDescription": "…",               // 140–160 chars, mention free
      "intro": "…",                         // 40–70 words, specific to this person + occasion
      "messages": [{ "t": "…", "tone": "funny" }]
    }
  }
}
```

`tone` is one of: `heartfelt`, `funny`, `short`, `formal`, `religious`, `poetic`.

### Counts (quality gate, enforced by `npm run audit:content`)

| Page | Minimum |
|---|---|
| `/cards/<occasion>/` | intro (2 paragraphs), 4 FAQ, 12 messages, 6 headlines |
| `/cards/<occasion>/<recipient>/` | title, intro, 8 messages for that recipient |
| `/what-to-write/<occasion>/` | 24 messages in total (general + recipients) |

English targets: 36–40 general messages, 10–14 per recipient.
Other languages: 20+ general, 8+ per recipient (only recipients that make sense in that culture).

### Writing rules

- Write natively for the culture, never as a literal translation. Use the local
  name and customs of the occasion (e.g. Russian "День учителя", Turkish
  "Öğretmenler Günü", Hindi greetings for Diwali in Hindi).
- Messages are original. Never quote song lyrics, poems or film lines still
  under copyright. Proverbs and traditional blessings are fine.
- No brand names, no trademarked characters, no medical claims.
- Sympathy content is gentle and never funny.
- "Free" facts to keep consistent: YippeeWish is 100% free, no signup, no
  watermark, no ads, works in the browser, export PNG/PDF/MP4/GIF, send a link.
- Do not invent statistics or dates.
