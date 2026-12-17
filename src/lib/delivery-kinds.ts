/** The serialized allowlist. Old links retain their original delivery IDs. */
export const LEGACY_DELIVERY_KINDS = ['envelope', 'giftbox', 'curtain', 'polaroid', 'scratch'] as const;
export const STUDIO_DELIVERY_KINDS = [
  'ribbon-pull', 'wax-seal', 'sliding-drawer', 'paper-fold', 'cinema-iris',
  'sun-dial', 'vinyl-sleeve', 'viewfinder', 'glass-portal', 'book-cover',
  'lantern', 'paper-tear', 'matchbox', 'silk-wrap', 'star-map',
  'music-box', 'window-shutters', 'ticket-stub', 'kaleidoscope', 'lift-elevator',
] as const;
export const DELIVERY_KINDS = [...LEGACY_DELIVERY_KINDS, ...STUDIO_DELIVERY_KINDS] as const;
export type DeliveryKind = typeof DELIVERY_KINDS[number];
const known: ReadonlySet<string> = new Set(DELIVERY_KINDS);
export const isDeliveryKind = (value: unknown): value is DeliveryKind => typeof value === 'string' && known.has(value);
