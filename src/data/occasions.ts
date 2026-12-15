/**
 * Occasion registry (language-neutral). Localized names, copy, FAQ and the
 * "what to write" library live in content/<lang>/occasions/<slug>.json.
 * A page for an occasion is only generated in a language when that file
 * exists and passes the quality gate in src/lib/content.ts.
 */
import type { Effect } from '../engine/types';

export type OccasionKind = 'life' | 'holiday' | 'everyday';

export interface Occasion {
  slug: string;
  kind: OccasionKind;
  /** Main sticker (public/stickers/<name>.svg). */
  sticker: string;
  stickers: string[];
  effect: Effect;
  music: string;
  /** Palette ids from src/data/palettes.ts that suit the occasion. */
  palettes: string[];
  /** Recipient slugs that get their own page for this occasion. */
  recipients: string[];
  /** Languages where this occasion is culturally prominent (boosted in nav/home). */
  featuredIn?: string[];
  /** Video greetings make sense for this occasion (gets a /video-greetings/ page). */
  video: boolean;
}

const FAMILY = ['mom', 'dad', 'wife', 'husband', 'sister', 'brother', 'grandma', 'grandpa', 'son', 'daughter'];
const PARTNERS = ['wife', 'husband', 'girlfriend', 'boyfriend'];
const WORK = ['coworker', 'boss', 'team'];
const EVERYONE = [...FAMILY, ...PARTNERS.slice(2), 'friend', 'best-friend', ...WORK, 'teacher', 'kid'];

export const OCCASIONS: Occasion[] = [
  { slug: 'birthday', kind: 'life', sticker: 'birthday-cake', stickers: ['balloon', 'party-popper', 'wrapped-gift', 'cupcake', 'partying-face', 'confetti-ball', 'crown'], effect: 'confetti', music: 'happy-birthday', palettes: ['candy', 'sunset', 'citrus', 'berry', 'pastel', 'midnight', 'mint'], recipients: EVERYONE, video: true },
  { slug: 'anniversary', kind: 'life', sticker: 'two-hearts', stickers: ['ring', 'rose', 'clinking-glasses', 'sparkling-heart', 'bouquet', 'love-letter'], effect: 'hearts', music: 'tender-heart', palettes: ['blush', 'wine', 'gold', 'midnight', 'pastel'], recipients: ['wife', 'husband', 'girlfriend', 'boyfriend', 'mom', 'dad', 'coworker', 'friend'], video: true },
  { slug: 'wedding', kind: 'life', sticker: 'ring', stickers: ['bouquet', 'dove', 'clinking-glasses', 'two-hearts', 'bell', 'sparkling-heart'], effect: 'petals', music: 'canon', palettes: ['ivory', 'gold', 'sage', 'blush'], recipients: ['friend', 'best-friend', 'sister', 'brother', 'coworker', 'son', 'daughter'], video: true },
  { slug: 'engagement', kind: 'life', sticker: 'ring', stickers: ['gem-stone', 'sparkling-heart', 'clinking-glasses', 'rose'], effect: 'sparkles', music: 'tender-heart', palettes: ['blush', 'gold', 'ivory', 'midnight'], recipients: ['friend', 'best-friend', 'sister', 'brother', 'coworker'], video: true },
  { slug: 'baby-shower', kind: 'life', sticker: 'baby-bottle', stickers: ['teddy-bear', 'baby', 'hatching-chick', 'balloon', 'star'], effect: 'bubbles', music: 'twinkle', palettes: ['babyblue', 'pastel', 'mint', 'blush'], recipients: ['friend', 'sister', 'coworker', 'daughter'], video: false },
  { slug: 'new-baby', kind: 'life', sticker: 'baby', stickers: ['teddy-bear', 'baby-bottle', 'hatching-chick', 'star', 'rainbow'], effect: 'bubbles', music: 'twinkle', palettes: ['babyblue', 'pastel', 'mint', 'blush', 'citrus'], recipients: ['friend', 'sister', 'brother', 'coworker', 'son', 'daughter'], video: true },
  { slug: 'graduation', kind: 'life', sticker: 'graduation-cap', stickers: ['1st-place-medal', 'trophy', 'books', 'rocket', 'party-popper', 'shooting-star'], effect: 'confetti', music: 'ode-to-joy', palettes: ['navy', 'gold', 'midnight', 'citrus'], recipients: ['son', 'daughter', 'friend', 'sister', 'brother', 'kid'], video: true },
  { slug: 'retirement', kind: 'life', sticker: 'palm-tree', stickers: ['beach-with-umbrella', 'sun', 'trophy', 'clinking-glasses', 'hot-beverage'], effect: 'confetti', music: 'sunny-day', palettes: ['ocean', 'sunset', 'gold', 'sage'], recipients: ['coworker', 'boss', 'dad', 'mom', 'teacher'], video: true },
  { slug: 'congratulations', kind: 'life', sticker: 'party-popper', stickers: ['trophy', '1st-place-medal', 'clapping-hands', 'raising-hands', 'confetti-ball', 'sparkles'], effect: 'confetti', music: 'party-time', palettes: ['citrus', 'candy', 'gold', 'midnight'], recipients: ['friend', 'coworker', 'son', 'daughter', 'team', 'boss'], video: true },
  { slug: 'thank-you', kind: 'everyday', sticker: 'folded-hands', stickers: ['bouquet', 'red-heart', 'sunflower', 'sparkles', 'hugging-face'], effect: 'sparkles', music: 'sunny-day', palettes: ['sage', 'blush', 'citrus', 'ivory', 'ocean'], recipients: ['teacher', 'coworker', 'boss', 'team', 'friend', 'mom', 'dad'], video: true },
  { slug: 'get-well', kind: 'everyday', sticker: 'sunflower', stickers: ['hot-beverage', 'teddy-bear', 'rainbow', 'adhesive-bandage', 'tulip', 'hugging-face'], effect: 'sparkles', music: 'quiet-light', palettes: ['citrus', 'mint', 'sage', 'babyblue'], recipients: ['friend', 'mom', 'dad', 'coworker', 'grandma', 'grandpa', 'kid'], video: false },
  { slug: 'sympathy', kind: 'everyday', sticker: 'dove', stickers: ['candle', 'herb', 'tulip', 'seedling'], effect: 'none', music: 'quiet-light', palettes: ['ivory', 'sage', 'dusk'], recipients: ['friend', 'coworker'], video: false },
  { slug: 'thinking-of-you', kind: 'everyday', sticker: 'red-heart', stickers: ['hugging-face', 'sunflower', 'rainbow', 'hot-beverage', 'love-letter'], effect: 'hearts', music: 'tender-heart', palettes: ['blush', 'sage', 'pastel', 'dusk'], recipients: ['friend', 'mom', 'best-friend'], video: false },
  { slug: 'love', kind: 'everyday', sticker: 'sparkling-heart', stickers: ['kiss-mark', 'rose', 'love-letter', 'two-hearts', 'smiling-face-with-hearts'], effect: 'hearts', music: 'tender-heart', palettes: ['blush', 'wine', 'berry', 'candy'], recipients: PARTNERS, video: true },
  { slug: 'friendship', kind: 'everyday', sticker: 'handshake', stickers: ['two-hearts', 'hugging-face', 'sun', 'rainbow', 'sunflower'], effect: 'sparkles', music: 'sunny-day', palettes: ['citrus', 'candy', 'mint', 'pastel'], recipients: ['friend', 'best-friend'], video: true },
  { slug: 'good-luck', kind: 'everyday', sticker: 'four-leaf-clover', stickers: ['shooting-star', 'rocket', 'thumbs-up', 'sparkles', 'glowing-star'], effect: 'sparkles', music: 'sunny-day', palettes: ['mint', 'citrus', 'navy', 'sage'], recipients: ['friend', 'coworker', 'son', 'daughter', 'kid'], video: true },
  { slug: 'farewell', kind: 'life', sticker: 'waving-hand', stickers: ['airplane', 'briefcase', 'red-heart', 'clinking-glasses'], effect: 'confetti', music: 'auld-lang-syne', palettes: ['ocean', 'sunset', 'navy', 'gold'], recipients: ['coworker', 'boss', 'team', 'friend', 'teacher'], video: true },
  { slug: 'new-job', kind: 'life', sticker: 'briefcase', stickers: ['rocket', 'party-popper', 'light-bulb', 'thumbs-up', 'necktie'], effect: 'confetti', music: 'party-time', palettes: ['navy', 'citrus', 'mint', 'gold'], recipients: ['friend', 'coworker', 'son', 'daughter', 'husband', 'wife'], video: true },
  { slug: 'housewarming', kind: 'life', sticker: 'house', stickers: ['seedling', 'wrapped-gift', 'clinking-glasses', 'key', 'cactus'].filter((s) => s !== 'key'), effect: 'confetti', music: 'sunny-day', palettes: ['sage', 'citrus', 'terracotta', 'mint'], recipients: ['friend', 'coworker', 'sister', 'brother'], video: false },
  { slug: 'apology', kind: 'everyday', sticker: 'bouquet', stickers: ['folded-hands', 'red-heart', 'tulip', 'hugging-face'], effect: 'petals', music: 'tender-heart', palettes: ['blush', 'pastel', 'sage'], recipients: ['friend', 'wife', 'husband', 'girlfriend', 'boyfriend', 'mom'], video: false },
  { slug: 'bon-voyage', kind: 'life', sticker: 'airplane', stickers: ['palm-tree', 'beach-with-umbrella', 'camera', 'sun', 'ringed-planet'], effect: 'balloons', music: 'sunny-day', palettes: ['ocean', 'sunset', 'citrus'], recipients: ['friend', 'coworker'], video: false },
  { slug: 'valentines-day', kind: 'holiday', sticker: 'heart-with-ribbon', stickers: ['rose', 'kiss-mark', 'love-letter', 'sparkling-heart', 'chocolate-bar', 'smiling-face-with-hearts'], effect: 'hearts', music: 'tender-heart', palettes: ['blush', 'wine', 'berry', 'candy'], recipients: [...PARTNERS, 'friend', 'mom', 'kid'], video: true },
  { slug: 'mothers-day', kind: 'holiday', sticker: 'bouquet', stickers: ['tulip', 'red-heart', 'cherry-blossom', 'hot-beverage', 'rose'], effect: 'petals', music: 'tender-heart', palettes: ['blush', 'pastel', 'sage', 'ivory'], recipients: ['mom', 'grandma', 'wife'], video: true },
  { slug: 'fathers-day', kind: 'holiday', sticker: 'necktie', stickers: ['trophy', 'top-hat', 'glasses', 'hot-beverage', 'guitar'], effect: 'confetti', music: 'sunny-day', palettes: ['navy', 'ocean', 'terracotta', 'midnight'], recipients: ['dad', 'grandpa', 'husband'], video: true },
  { slug: 'womens-day', kind: 'holiday', sticker: 'tulip', stickers: ['bouquet', 'sparkles', 'cherry-blossom', 'red-heart', 'sunflower'], effect: 'petals', music: 'sunny-day', palettes: ['blush', 'berry', 'pastel', 'mint'], recipients: ['mom', 'wife', 'girlfriend', 'coworker', 'grandma', 'sister', 'teacher'], featuredIn: ['ru', 'tr', 'vi', 'pl', 'it', 'zh-hans'], video: true },
  { slug: 'teachers-day', kind: 'holiday', sticker: 'books', stickers: ['red-apple', 'pencil', 'graduation-cap', 'light-bulb', 'bouquet'], effect: 'sparkles', music: 'sunny-day', palettes: ['citrus', 'sage', 'navy'], recipients: ['teacher'], featuredIn: ['ru', 'tr', 'vi', 'hi', 'ko', 'zh-hans'], video: false },
  { slug: 'christmas', kind: 'holiday', sticker: 'christmas-tree', stickers: ['snowman', 'bell', 'wrapped-gift', 'snowflake', 'candle', 'star'], effect: 'snow', music: 'jingle-bells', palettes: ['evergreen', 'cranberry', 'snow', 'gold', 'midnight'], recipients: [...FAMILY, 'friend', 'coworker', 'boss', 'team', 'teacher'], video: true },
  { slug: 'new-year', kind: 'holiday', sticker: 'fireworks', stickers: ['bottle-with-popping-cork', 'clinking-glasses', 'sparkler', 'party-popper', 'hourglass-done', 'spiral-calendar'], effect: 'fireworks', music: 'auld-lang-syne', palettes: ['midnight', 'gold', 'navy', 'berry'], recipients: ['friend', 'coworker', 'boss', 'team', 'mom', 'dad'], video: true },
  { slug: 'hanukkah', kind: 'holiday', sticker: 'candle', stickers: ['star', 'sparkles', 'doughnut', 'wrapped-gift'], effect: 'sparkles', music: 'festival-lights', palettes: ['navy', 'babyblue', 'gold'], recipients: ['friend', 'coworker'], video: false },
  { slug: 'diwali', kind: 'holiday', sticker: 'diya-lamp', stickers: ['sparkler', 'fireworks', 'candy', 'sparkles', 'hibiscus'], effect: 'sparkles', music: 'festival-lights', palettes: ['marigold', 'saffron', 'midnight', 'gold'], recipients: ['friend', 'mom', 'dad', 'coworker', 'boss', 'team'], featuredIn: ['hi', 'en'], video: true },
  { slug: 'holi', kind: 'holiday', sticker: 'rainbow', stickers: ['sparkles', 'candy', 'partying-face', 'hibiscus'], effect: 'confetti', music: 'festival-lights', palettes: ['candy', 'citrus', 'saffron'], recipients: ['friend', 'coworker', 'team'], featuredIn: ['hi', 'en'], video: true },
  { slug: 'raksha-bandhan', kind: 'holiday', sticker: 'ribbon', stickers: ['sparkles', 'candy', 'wrapped-gift', 'two-hearts'], effect: 'sparkles', music: 'festival-lights', palettes: ['saffron', 'marigold', 'berry'], recipients: ['sister', 'brother'], featuredIn: ['hi'], video: false },
  { slug: 'ramadan', kind: 'holiday', sticker: 'star-and-crescent', stickers: ['crescent-moon', 'mosque', 'red-paper-lantern', 'glowing-star', 'dumpling'].filter((s) => s !== 'dumpling'), effect: 'lanterns', music: 'quiet-light', palettes: ['emerald', 'midnight', 'gold', 'dusk'], recipients: ['friend', 'coworker', 'mom', 'dad'], featuredIn: ['ar', 'tr', 'id', 'hi'], video: true },
  { slug: 'eid-al-fitr', kind: 'holiday', sticker: 'crescent-moon', stickers: ['mosque', 'star-and-crescent', 'red-paper-lantern', 'wrapped-gift', 'sparkles'], effect: 'lanterns', music: 'festival-lights', palettes: ['emerald', 'gold', 'midnight', 'ivory'], recipients: ['friend', 'mom', 'dad', 'coworker', 'boss', 'team'], featuredIn: ['ar', 'tr', 'id', 'hi'], video: true },
  { slug: 'eid-al-adha', kind: 'holiday', sticker: 'mosque', stickers: ['crescent-moon', 'star-and-crescent', 'red-paper-lantern', 'sparkles'], effect: 'lanterns', music: 'festival-lights', palettes: ['emerald', 'gold', 'midnight', 'ivory'], recipients: ['friend', 'mom', 'dad', 'coworker'], featuredIn: ['ar', 'tr', 'id'], video: true },
  { slug: 'lunar-new-year', kind: 'holiday', sticker: 'red-envelope', stickers: ['red-paper-lantern', 'firecracker', 'tangerine', 'dumpling', 'fireworks'], effect: 'lanterns', music: 'festival-lights', palettes: ['lucky', 'gold', 'cranberry'], recipients: ['friend', 'mom', 'dad', 'coworker', 'boss', 'grandma', 'grandpa'], featuredIn: ['zh-hans', 'ko', 'vi', 'th', 'id'], video: true },
  { slug: 'mid-autumn-festival', kind: 'holiday', sticker: 'moon-cake', stickers: ['red-paper-lantern', 'crescent-moon', 'rabbit-face', 'teacup-without-handle'], effect: 'lanterns', music: 'quiet-light', palettes: ['dusk', 'gold', 'midnight'], recipients: ['friend', 'mom', 'dad', 'coworker'], featuredIn: ['zh-hans', 'vi', 'ko'], video: false },
  { slug: 'chuseok', kind: 'holiday', sticker: 'rice-cracker', stickers: ['crescent-moon', 'red-apple', 'maple-leaf', 'wrapped-gift'], effect: 'petals', music: 'quiet-light', palettes: ['terracotta', 'gold', 'dusk'], recipients: ['friend', 'mom', 'dad', 'coworker'], featuredIn: ['ko'], video: false },
  { slug: 'songkran', kind: 'holiday', sticker: 'bubbles', stickers: ['sun', 'palm-tree', 'hibiscus', 'coconut'], effect: 'bubbles', music: 'sunny-day', palettes: ['ocean', 'citrus', 'mint'], recipients: ['friend', 'mom', 'dad', 'coworker'], featuredIn: ['th'], video: false },
  { slug: 'nowruz', kind: 'holiday', sticker: 'seedling', stickers: ['tulip', 'egg', 'sun', 'cherry-blossom', 'herb'], effect: 'petals', music: 'festival-lights', palettes: ['sage', 'mint', 'pastel', 'gold'], recipients: ['friend', 'mom', 'dad', 'coworker'], featuredIn: ['ru', 'tr', 'ar'], video: true },
  { slug: 'easter', kind: 'holiday', sticker: 'hatching-chick', stickers: ['egg', 'rabbit-face', 'tulip', 'cherry-blossom', 'butterfly'], effect: 'petals', music: 'sunny-day', palettes: ['pastel', 'mint', 'citrus', 'babyblue'], recipients: ['friend', 'mom', 'dad', 'grandma', 'kid', 'coworker'], video: false },
  { slug: 'thanksgiving', kind: 'holiday', sticker: 'turkey', stickers: ['fallen-leaf', 'maple-leaf', 'folded-hands', 'red-apple'], effect: 'petals', music: 'sunny-day', palettes: ['terracotta', 'marigold', 'sage'], recipients: ['friend', 'mom', 'dad', 'coworker', 'team'], featuredIn: ['en'], video: false },
  { slug: 'halloween', kind: 'holiday', sticker: 'jack-o-lantern', stickers: ['ghost', 'candy', 'lollipop', 'mushroom', 'crescent-moon'], effect: 'bubbles', music: 'silly-hop', palettes: ['spooky', 'midnight', 'marigold'], recipients: ['friend', 'kid', 'coworker'], video: true },
];

export const OCCASION_BY_SLUG = new Map(OCCASIONS.map((o) => [o.slug, o]));

export const RECIPIENTS = [
  'mom', 'dad', 'wife', 'husband', 'girlfriend', 'boyfriend', 'friend', 'best-friend', 'sister', 'brother',
  'grandma', 'grandpa', 'son', 'daughter', 'kid', 'coworker', 'boss', 'team', 'teacher',
] as const;
export type Recipient = (typeof RECIPIENTS)[number];
