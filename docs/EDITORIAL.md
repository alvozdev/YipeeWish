# Public guides and RSS

- Add only ready-to-publish originals to `src/data/editorial.ts`; no private card, group, management, or draft link belongs in that registry. Stable article slug doubles as permanent feed GUID.
- The same registry builds `/guides/<slug>/`, the linked `/guides/` index, a portrait JPEG using the actual product card, and `/rss.xml`. The theme-independent article slug should not change on edit. A published entry creates one Pinterest image, not multiple Pins per article.
- New formats should reuse the guide layout and structured references. The format labels are editorial categories, not automation: this change does not schedule publications, add an admin editor, or create videos.
- For a new event, confirm dates and link to its organizer, and write original practical context rather than copying a press release. Use a cited absolute instant for time-zone tables. Verify any included media is ours to publish.
- After deployment, verify an anonymous 200 for the feed, article and image; check sitemap and the article's canonical URL. In a Pinterest business account that has claimed the public site, use Settings → Create Pins in bulk → Auto-publish → Connect RSS feed, and choose the intended board. This app does not connect or post to Pinterest itself. [Pinterest RSS specs](https://help.pinterest.com/en/business/article/auto-publish-pins-from-your-rss-feed).
