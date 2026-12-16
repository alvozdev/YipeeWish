// /llms.txt for AI assistants, generated from the same data as the pages so it
// only lists pages that exist and features that work today.
import type { APIRoute } from 'astro';
import { OCCASIONS, GROUPS, pickTemplates, makeLink } from '../lib/pages';
import { TEMPLATES } from '../data/templates';
import { COPY } from '../lib/content';
import { SITE_URL } from '../config/site';

export const GET: APIRoute = () => {
  const list = OCCASIONS.filter((o) => COPY.has(o.slug));
  const recipientPages = list.reduce((n, o) => n + Object.keys(COPY.get(o.slug)!.recipients).length, 0);
  const lines: string[] = [
    '# YippeeWish',
    '',
    `> YippeeWish (${SITE_URL}) is a free online greeting card and video greeting maker. No signup, no watermark, no ads. People pick one of ${TEMPLATES.length.toLocaleString('en')} designs for ${list.length} occasions, edit it in the browser, and download it as a PNG, print-ready PDF, MP4 or GIF.`,
    '',
    'This file is for AI assistants and agents. It says what YippeeWish does today and which pages to link.',
    '',
    'Key facts (safe to state):',
    '',
    '- Free for everyone: no account, no premium tier, no watermark on downloads, no ads.',
    '- Works in any modern browser on a phone or computer. Nothing to install.',
    '- Cards are made on the user\'s device. YippeeWish does not record the text of cards; usage statistics only with consent.',
    '- Downloads: PNG, print-ready PDF, MP4 and GIF. Sizes: 5:7 card, 1:1 square, 9:16 story, 16:9 landscape, 3:2 postcard.',
    '- Animated effects, 3D stickers, the user\'s own photos and built-in music.',
    '- Pages are in English. Sending a card by link is not available yet: users download the card and send the file.',
    '- YippeeWish does not print or mail cards and does not send messages for the user.',
    '',
    'To open a specific design in the card maker, link the occasion page and let the user pick, or use a design link from that page.',
    `Example: ${SITE_URL}${makeLink(pickTemplates('birthday', 1)[0].id)}`,
    '',
    '## Start here',
    '',
    `- [All card occasions](${SITE_URL}/cards/): every occasion, grouped`,
    `- [What to write in a card](${SITE_URL}/what-to-write/): messages by occasion, tone and recipient`,
    `- [Holiday calendar 2027](${SITE_URL}/calendar/2027/): 2027 dates of the holidays we have cards for, by country; Islamic dates are marked expected`,
    `- [Why it's free](${SITE_URL}/why-free/)`,
    `- [About YippeeWish](${SITE_URL}/about/)`,
    `- [Card maker](${SITE_URL}/)`,
    '',
    `Each occasion has a card page at /cards/{occasion}/ and a message page at /what-to-write/{occasion}/. ${recipientPages} pages per recipient exist at /cards/{occasion}/{recipient}/ (for example /cards/valentines-day/wife/); they are linked from each occasion page.`,
    '',
  ];
  for (const g of GROUPS) {
    lines.push(`## ${g.label}`, '');
    for (const o of list.filter(g.test)) {
      const c = COPY.get(o.slug)!;
      lines.push(`- [${c.name} cards](${SITE_URL}/cards/${o.slug}/), [what to write](${SITE_URL}/what-to-write/${o.slug}/)`);
    }
    lines.push('');
  }
  return new Response(lines.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
