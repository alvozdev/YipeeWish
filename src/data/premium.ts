import type { FormatId, Scene, TextEl, El } from '../engine/types';
import { FORMATS } from '../engine/types';
import type { Palette } from './palettes';
import { fontForScript, LANG_SCRIPT } from '../engine/fonts';

export const PREMIUM_STYLES = [
  { id: 'engraving', title: 'Ink & Ivory', layout: 'framed', palette: 'ivory' },
  { id: 'letterpress', title: 'Letterpress', layout: 'postcard', palette: 'ivory' },
  { id: 'modernist', title: 'Modern Folio', layout: 'arch', palette: 'sage' },
  { id: 'nocturne', title: 'Evening Gilt', layout: 'spotlight', palette: 'midnight' },
] as const;
export type PremiumStyle = (typeof PREMIUM_STYLES)[number]['id'];

const GROUPS: Record<string, string> = {
  'atelier/candle-cake': 'birthday belated-birthday',
  'atelier/interlocking-rings': 'anniversary wedding engagement',
  'atelier/tiny-booties': 'baby-shower new-baby',
  'atelier/academic-laurel': 'graduation',
  'atelier/botanical-bouquet': 'thank-you get-well apology mothers-day womens-day name-day',
  'atelier/olive-branch': 'sympathy earth-day',
  'atelier/stitched-heart': 'thinking-of-you love valentines-day sending-hugs galentines-day nurses-day doctors-day',
  'folio/palm': 'retirement',
  'folio/fireworks': 'congratulations new-year dussehra',
  'folio/letter': 'friendship miss-you farewell',
  'folio/clover': 'good-luck st-patricks-day',
  'folio/case': 'new-job',
  'folio/house': 'housewarming',
  'folio/plane': 'bon-voyage',
  'folio/book': 'teachers-day blessed-sunday',
  'folio/fir': 'christmas',
  'folio/star': 'orthodox-christmas',
  'folio/menorah': 'hanukkah',
  'folio/diya': 'diwali navratri',
  'folio/rainbow': 'holi cheer-up',
  'folio/ribbon': 'raksha-bandhan',
  'folio/crescent-star': 'ramadan eid-al-fitr',
  'folio/temple': 'eid-al-adha jumma-mubarak',
  'folio/red-packet': 'lunar-new-year',
  'folio/moon-pastry': 'mid-autumn-festival',
  'folio/rice-cakes': 'chuseok',
  'folio/water': 'songkran',
  'folio/seedling': 'nowruz',
  'folio/egg': 'easter',
  'folio/harvest': 'thanksgiving',
  'folio/pumpkin': 'halloween',
  'folio/sunrise': 'good-morning good-evening',
  'folio/moon': 'good-night',
  'folio/sun': 'good-afternoon have-a-nice-day australia-day',
  'folio/balloons': 'happy-weekend happy-friday childrens-day april-fools',
  'folio/coffee': 'happy-monday fathers-day',
  'folio/award': 'promotion',
  'folio/dove': 'baptism first-communion',
  'folio/scroll': 'bar-mitzvah bat-mitzvah',
  'folio/gift': 'quinceanera',
  'folio/paw': 'pet-birthday',
  'folio/lotus': 'vesak ganesh-chaturthi',
  'folio/disc': 'mardi-gras',
  'folio/kite': 'makar-sankranti',
  'folio/wheel': 'republic-day-india',
  'folio/lantern': 'lantern-festival',
  'folio/kinara': 'kwanzaa',
};
const ART = new Map(Object.entries(GROUPS).flatMap(([motif, slugs]) => slugs.split(' ').map((slug) => [slug, motif])));
export const premiumMotif = (slug: string) => ART.get(slug);

const colorways: Record<PremiumStyle, [string, string, string, string]> = {
  engraving: ['#faf4e8', '#40322e', '#94614c', '#e8d5b8'],
  letterpress: ['#efe4df', '#4b3138', '#905d66', '#f9efdd'],
  modernist: ['#e2e9db', '#273a31', '#576c50', '#f9f1db'],
  nocturne: ['#252832', '#f8eedc', '#d1b180', '#f1dfb7'],
};

/** Premium scenes use the same editable elements, motion, and render/export
 * pipeline as ordinary cards. Only original vector artwork is used. */
export function premiumScene(
  style: PremiumStyle, motif: string, input: { headline: string; subline: string; lang: string; format?: FormatId }, music?: string, customPalette?: Palette,
): Scene {
  const { w, h } = FORMATS[input.format ?? 'card'];
  const d = Math.min(w, h);
  const wide = w > h * 1.2;
  const [paper, ink, accent] = colorways[style];
  const press = style === 'letterpress', modern = style === 'modernist', night = style === 'nocturne';
  const script = LANG_SCRIPT[input.lang] ?? 'latin';
  const artworkX = w * (wide ? .29 : press ? .33 : .5);
  const textX = w * (wide ? .68 : .5);
  const artworkY = h * (wide ? .5 : press ? .28 : .33);
  const headlineY = h * (wide ? .43 : .61);
  const sublineY = h * (wide ? .67 : .80);
  const size = d * (night ? .50 : modern ? .49 : press ? .47 : .48);
  const textWidth = w * (wide ? .49 : .79);
  const els: El[] = [];
  els.push({
    type: 'sticker', id: 'artwork-mount', src: `/stickers/studio/${style}.svg`,
    x: artworkX, y: artworkY, w: size, h: size,
    anim: { in: 'fade', dur: .75 },
  });
  els.push({
    type: 'sticker', id: 'main', src: `/stickers/${motif}.svg`, x: artworkX, y: artworkY,
    w: size * (night || modern || press ? .61 : .72), h: size * (night || modern || press ? .61 : .72),
    anim: { in: 'rise', delay: .15, dur: .85, loop: 'breathe' },
  });
  const line = (id: string, x: number, y: number, width: number): El =>
    ({ type: 'shape', id, shape: 'line', x, y, w: width, h: d * .002, fill: { type: 'solid', color: customPalette?.accent ?? accent } });
  if (modern) els.push(line('rule-top', w * .5, h * .085, w * .78), line('rule-bottom', w * .5, h * .915, w * .78));
  else els.push(line('rule', textX, h * (wide ? .55 : .714), d * (press ? .23 : .105)));
  const text = (id: string, value: string, y: number, main: boolean): TextEl => ({
    type: 'text', id, role: id, text: value, x: textX, y, w: textWidth, h: h * (main ? .22 : .155),
    font: fontForScript(main ? (modern ? 'outfit' : press ? 'cormorant' : 'fraunces') : press ? 'outfit' : 'cormorant', script),
    weight: main ? 600 : 500, align: 'center', size: d * (main ? (wide ? .082 : .093) : .049),
    lineHeight: main ? 1.02 : 1.16, color: customPalette?.ink ?? ink, letterSpacing: modern && main ? -.02 : 0,
    anim: { in: main ? 'rise' : 'fade', delay: main ? .44 : .9, dur: .7 },
  });
  els.push(text('headline', input.headline, headlineY, true), text('subline', input.subline, sublineY, false));
  return {
    v: 1, w, h, bg: customPalette?.bg ?? { type: 'solid', color: paper },
    frame: !modern ? { kind: press ? 'inset' : night ? 'corners' : 'double', color: customPalette?.accent ?? accent, width: d * .0024, inset: d * .048 } : undefined,
    elements: els, effects: [], music, duration: 8,
  };
}
