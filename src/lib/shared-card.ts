import type { Scene } from '../engine/types';
import type { Delivery } from '../../preview/reveal';

export interface SharedCard {
  version: 1;
  scene: Scene;
  occasion: string;
  palette: string;
  delivery: Delivery;
  from: string;
}

export const CARD_ID = /^[a-f0-9]{32}$/;
export const BUNDLED_ART = /^\/?(?:packs|stickers)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:svg|png|webp|jpg)$/i;
export const MAX_CARD_BYTES = 1_500_000;
export const MAX_PHOTOS = 4;
export const MAX_PHOTO_SIDE = 384;
export const CARD_LIFE = 730 * 86_400_000;

export function cardUrl(id: string, origin: string) {
  return new URL('/card/?id=' + id, origin).href;
}

export interface Signature { name: string; message: string }
export const MAX_SIGNATURES = 30;
export const MAX_SIGNATURE_NAME = 40;
export const MAX_SIGNATURE_MESSAGE = 500;

export function inviteUrl(id: string, origin: string) {
  return new URL('/group/?invite=' + id, origin).href;
}

export function groupOrganizerUrl(id: string, token: string, origin: string) {
  return new URL('/group/?organizer=' + id + '#key=' + token, origin).href;
}
