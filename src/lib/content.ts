// English page copy from content/en (Astro only: uses import.meta.glob).
export interface Message { t: string; tone: string }
export interface OccasionCopy {
  slug: string;
  name: string;
  cardsTitle: string;
  metaTitle: string;
  metaDescription: string;
  writeTitle: string;
  writeMetaDescription: string;
  headlines: string[];
  sublines: string[];
  intro: string[];
  facts?: string;
  howTo: string[];
  tips: string[];
  faq: { q: string; a: string }[];
  messages: Message[];
  recipients: Record<string, RecipientCopy>;
}
export interface RecipientCopy { title: string; metaDescription: string; intro: string; messages: Message[] }

const files = import.meta.glob<OccasionCopy>('../../content/en/occasions/*.json', { eager: true, import: 'default' });
export const COPY = new Map<string, OccasionCopy>(Object.values(files).map((c) => [c.slug, c]));

import recipients from '../../content/en/recipients.json';
export const RECIPIENT_NAMES = recipients as Record<string, { name: string; for: string }>;


export const TONE_LABEL: Record<string, string> = {
  heartfelt: 'Heartfelt',
  funny: 'Funny',
  short: 'Short and sweet',
  formal: 'Formal',
  religious: 'Faith and blessings',
  poetic: 'Poetic',
};
