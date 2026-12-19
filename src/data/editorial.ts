/**
 * Public editorial source of truth. A new entry renders a guide, index entry,
 * original cover and RSS item. Keep slugs stable. Drafts belong outside GUIDES.
 */
export const GUIDE_FORMATS = {
  'event-guide': 'Event guide',
  'news-explainer': 'News explainer',
  'studio-walkthrough': 'Studio walkthrough',
  'holiday-calendar': 'Holiday calendar',
  'writing-lab': 'Writing lab',
  'community-story': 'Community story',
} as const;

export interface Guide {
  slug: string;
  title: string;
  description: string;
  published: string;
  format: keyof typeof GUIDE_FORMATS;
  occasion: string;
  template: string;
  coverAlt: string;
  pinTitle: readonly string[];
  pinKicker: string;
  palette: { field: string; ink: string; accent: string; inset: string };
  lead: string;
  event?: { instant: string; heading: string; intro: string; cities: readonly { name: string; zone: string }[] };
  video?: { path: string; captions: string; label: string; duration: string };
  sources?: readonly { name: string; url: string }[];
  sections: readonly { heading: string; paragraphs: readonly string[]; example?: string }[];
  checklist: readonly string[];
}

export const GUIDES: readonly Guide[] = [{
  slug: 'times-square-new-year-2027-countdown',
  title: 'The 2027 Times Square countdown, in your time zone',
  description: 'See when the 2027 Times Square Ball Drop lands in six cities, and make a New Year card that reaches someone at their own midnight.',
  published: '2026-12-19T10:40:00Z',
  format: 'event-guide',
  occasion: 'new-year',
  template: 'new-year-premium-nocturne',
  coverAlt: 'An original YippeeWish cover showing the gold and plum Evening Gilt New Year greeting card',
  pinTitle: ['The 2027 countdown', 'in your time zone'],
  pinKicker: 'THE TIMES SQUARE COUNTDOWN',
  palette: { field: '#161a30', ink: '#f8eacb', accent: '#e1bb76', inset: '#232940' },
  lead: 'The 2027 numerals arrived in Times Square on December 17. They’ll light up at New York’s midnight. If you’re watching or sending a card to someone abroad, their midnight may be hours earlier or later.',
  event: {
    instant: '2027-01-01T05:00:00Z',
    heading: 'When the ball reaches the bottom',
    intro: 'These times are for the same moment in New York, not for each city’s own New Year countdown. The final descent starts one minute before these times.',
    cities: [
      { name: 'Los Angeles', zone: 'America/Los_Angeles' },
      { name: 'New York', zone: 'America/New_York' },
      { name: 'London', zone: 'Europe/London' },
      { name: 'Paris', zone: 'Europe/Paris' },
      { name: 'Ho Chi Minh City', zone: 'Asia/Ho_Chi_Minh' },
      { name: 'Sydney', zone: 'Australia/Sydney' },
    ],
  },
  sections: [
    {
      heading: 'Pick the midnight you actually mean',
      paragraphs: [
        'If you and a friend are watching the Times Square countdown together, send your greeting at the shared moment in the table. If you want the card to arrive as their own year starts, instead set a reminder for midnight in their city. Los Angeles, for example, is still at 9 p.m. when New York turns the page.',
        'A greeting sent a little early works too. Add “Open this when it’s midnight where you are” in your message, especially if your own midnight is the more convenient time to write.',
      ],
      example: 'It’s still December here, but I wanted to be part of your January. Let’s get that Sunday coffee on the calendar this year.',
    },
    {
      heading: 'Make an animated card without filming the event',
      paragraphs: [
        'Open the gold and plum Evening Gilt template in Studio. Swap in their name and one shared plan, then use Delivery to pick an envelope or another opening. Try the opening once yourself and read the greeting with sound off; the card should still make sense in a quiet room.',
        'In Send, create the recipient link and copy that one to your chat. If you want a joint greeting, collect wishes using the separate signing links first. The recipient link is the reveal; the signing and management links are not what you send to the recipient.',
      ],
    },
    {
      heading: 'Borrow the countdown idea, not the footage',
      paragraphs: [
        'Put one thing you want to leave in the old year in the chat message and one thing you want to do together next year on the card. If you are all in different cities, run a small countdown in the chat, then send the link at zero. That makes the reveal feel like part of something you’re doing together.',
        'Use your own card or an original export in a social post. The event program and broadcast are useful for planning; its footage and recordings are not part of your greeting.',
      ],
    },
  ],
  checklist: ['Choose the shared countdown or the recipient’s local midnight.', 'Test the finished card in recipient preview.', 'Copy the recipient link, not the signing or management link.'],
  video: { path: '/editorial/times-square-studio-demo.mp4', captions: '/editorial/times-square-studio-demo.en.vtt',
    label: 'YippeeWish Studio: preview and open the Evening Gilt card', duration: 'PT11S' },
  sources: [
    { name: 'Times Square Alliance: 2027 numeral arrival, December 17–22', url: 'https://www.timessquarenyc.org/events/2027-numeral-arrival' },
    { name: 'Times Square Alliance: confirmed December 31 broadcast and midnight program', url: 'https://www.timessquarenyc.org/nye/nye-pool-feed' },
  ],
}];

export const guidePath = (slug: string) => `/guides/${slug}/`;
export const guideImage = (slug: string) => `/editorial/${slug}.jpg`;
export const orderedGuides = () => [...GUIDES].sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));
