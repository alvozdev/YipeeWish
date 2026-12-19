import { GUIDE_FORMATS, guideImage, guidePath, orderedGuides } from '../data/editorial';

const xml = (value: string) => value.replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[c]!);

/** RSS 2.0, with one dedicated vertical image per guide. */
export function renderEditorialFeed(siteUrl: string) {
  const site = new URL(siteUrl).origin;
  const entries = orderedGuides();
  const items = entries.map((guide) => {
    const link = xml(site + guidePath(guide.slug));
    const image = xml(site + guideImage(guide.slug));
    return `    <item>
      <title>${xml(guide.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${xml(guide.description)}</description>
      <category>${xml(GUIDE_FORMATS[guide.format])}</category>
      <pubDate>${new Date(guide.published).toUTCString()}</pubDate>
      <media:content url="${image}" medium="image" type="image/jpeg" width="1000" height="1500"/>
    </item>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>YippeeWish Guides</title>
    <link>${xml(site)}/guides/</link>
    <description>Ideas for writing, designing and sending thoughtful greeting cards.</description>
    <language>en</language>
    <atom:link href="${xml(site)}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}
