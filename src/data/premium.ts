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
  letterpress: ['#efe4df', '#512a2a', '#905449', '#f9efdd'],
  modernist: ['#e2e9db', '#273a31', '#576c50', '#f9f1db'],
  nocturne: ['#252832', '#f8eedc', '#d1b180', '#f1dfb7'],
};

/**
 * Four different little stage productions. Decorations are regular v1
 * layers, so the same timing plays in editor, delivery and exported video.
 * The last pose also makes a complete PNG or printable card.
 */
export function premiumScene(
  style: PremiumStyle, motif: string, input: { headline: string; subline: string; lang: string; format?: FormatId }, music?: string, customPalette?: Palette,
): Scene {
  const { w, h } = FORMATS[input.format ?? 'card'];
  const d = Math.min(w, h), wide = w > h * 1.2;
  const [, ink, accent] = colorways[style];
  const press = style === 'letterpress', modern = style === 'modernist', night = style === 'nocturne';
  const quiet = motif === 'atelier/olive-branch';
  const script = LANG_SCRIPT[input.lang] ?? 'latin';
  const artworkX = w * (wide ? .265 : press ? .39 : modern ? .57 : .5);
  const artworkY = h * (wide ? .48 : press ? .305 : .32);
  const textX = w * (wide ? .69 : modern ? .47 : .5);
  const headlineY = h * (wide ? .405 : .64);
  const sublineY = h * (wide ? .655 : .83);
  const size = d * (wide ? .57 : press ? .55 : .60);
  const textWidth = w * (wide ? .48 : .83);
  const ruleColor = customPalette?.accent ?? accent;
  const els: El[] = [];
  const art = (id: string, file: string, x: number, y: number, dim: number, anim: El['anim'], opts: Partial<Pick<El, 'rot' | 'flipX' | 'opacity' | 'z'>> = {}) => {
    els.push({ type: 'sticker', id, src: `/stickers/${file}.svg`, x, y, w: dim, h: dim, anim, ...opts });
  };
  const plate = (id: string, x: number, y: number, width: number, height: number, color: string, anim: El['anim'], rot = 0) =>
    els.push({ type: 'shape', id, shape: 'rect', x, y, w: width, h: height, rot, radius: d * .017, fill: { type: 'solid', color }, anim });
  const rule = (id: string, x: number, y: number, width: number, delay: number) =>
    els.push({ type: 'shape', id, shape: 'line', x, y, w: width, h: d * .0028, fill: { type: 'solid', color: ruleColor }, anim: { in: 'unfold', delay, dur: .8 } });
  const mount = `studio/${style}`;
  if (style === 'engraving') {
    // Copperplate opens from its spine; leaves climb out in two passes.
    art('engraving-left', 'studio-motion/fern', artworkX - size * .305, artworkY + size * .12, size * .76,
      { in: 'unfold', delay: .17, dur: 1.5, loop: 'swing' }, { rot: -17, z: .18 });
    art('engraving-right', 'studio-motion/fern', artworkX + size * .305, artworkY + size * .12, size * .76,
      { in: 'unfold', delay: .43, dur: 1.5, loop: 'swing' }, { rot: 17, flipX: true, z: .18 });
    art('artwork-mount', mount, artworkX, artworkY, size * .87, { in: 'unfold', delay: .06, dur: 1.1 }, { z: .35 });
    art('main', motif, artworkX, artworkY, size * .58, { in: 'blur', delay: .58, dur: 1.1 }, { z: .65 });
    rule('plate-rule', textX, h * (wide ? .535 : .745), d * .23, .8);
  } else if (press) {
    // Offset papers snap into register, and the printed label drops on last.
    plate('press-shadow', artworkX + size * .21, artworkY + size * .09, size * .69, size * .55, '#a44743',
      { in: 'slide', delay: .04, dur: .46, loop: 'swing' }, 14);
    plate('press-paper', artworkX - size * .12, artworkY - size * .05, size * .74, size * .59, '#f8dfab',
      { in: 'flip', delay: .29, dur: .65, loop: 'hover3d' }, -16);
    art('press-register', 'studio-motion/register', artworkX + size * .26, artworkY - size * .18, size * .60,
      { in: 'pop', delay: .59, dur: .45, loop: 'wiggle' }, { rot: 14, z: .3 });
    art('artwork-mount', mount, artworkX, artworkY, size, { in: 'tilt', delay: .4, dur: .73 }, { z: .44 });
    art('main', motif, artworkX, artworkY, size * .53, { in: 'drop', delay: .63, dur: .55 }, { z: .7 });
    rule('press-rule', textX, h * (wide ? .54 : .75), d * .39, .43);
  } else if (modern) {
    // The Bauhaus disc turns while signed geometry orbits it in the opposite visual beat.
    art('orbital-geometry', 'studio-motion/orbit', artworkX, artworkY, size * 1.18,
      { in: 'spin', delay: .02, dur: .8, loop: 'spin' }, { z: .19 });
    art('artwork-mount', mount, artworkX, artworkY, size * .89,
      { in: 'zoom', delay: .18, dur: .65, loop: 'hover3d' }, { z: .51 });
    art('main', motif, artworkX, artworkY, size * .54, { in: 'pop', delay: .43, dur: .55, loop: 'float' }, { z: .72 });
    rule('index-top', w * .5, h * .085, w * .8, .04);
    rule('index-bottom', w * .5, h * .913, w * .8, .21);
  } else {
    // Observatory dial: slow revolving constellations and a gilded object
    // lifting forward into the light. Glints cross the moving medallion.
    art('celestial-orbit', 'studio-motion/stars', artworkX, artworkY, size * 1.24,
      { in: 'zoom', delay: 0, dur: 1.3, loop: 'spin' }, { z: .18, opacity: .8 });
    art('artwork-mount', mount, artworkX, artworkY, size,
      { in: 'rise3d', delay: .24, dur: 1.18, loop: 'hover3d' }, { z: .48 });
    art('main', motif, artworkX, artworkY, size * .53,
      { in: 'rise3d', delay: .31, dur: 1.18, loop: 'hover3d' }, { z: .7 });
    art('north-light', 'studio-motion/star', artworkX - size * .36, artworkY - size * .28, size * .19,
      { in: 'pop', delay: .57, dur: .6, loop: 'shimmer' }, { z: .85 });
    art('south-light', 'studio-motion/star', artworkX + size * .4, artworkY + size * .27, size * .14,
      { in: 'pop', delay: .88, dur: .65, loop: 'shimmer' }, { z: .86 });
    rule('gilt-rule', textX, h * (wide ? .535 : .75), d * .19, .97);
  }
  const text = (id: string, value: string, y: number, main: boolean): TextEl => ({
    type: 'text', id, role: id, text: value, x: textX, y, w: textWidth, h: h * (main ? .23 : .14),
    font: fontForScript(main ? (modern ? 'outfit' : press ? 'cormorant' : night ? 'playfair' : 'fraunces') : press ? 'outfit' : 'cormorant', script),
    weight: main ? 700 : 500, align: 'center', size: d * (main ? (wide ? .087 : .106) : .049),
    lineHeight: main ? 1.02 : 1.15, color: customPalette?.ink ?? ink, letterSpacing: main && modern ? -.018 : 0,
    anim: main
      ? { in: press ? 'tilt' : modern ? 'slide' : night ? 'letters' : 'type', delay: press ? .65 : night ? .94 : .63, dur: night ? 1.36 : .96 }
      : { in: press ? 'slide' : night ? 'blur' : 'fade', delay: night ? 1.5 : 1.13, dur: .79 },
  });
  els.push(text('headline', input.headline, headlineY, true), text('subline', input.subline, sublineY, false));
  const bg: Scene['bg'] = press ? { type: 'linear', angle: 154, stops: [[0, '#f9dfbb'], [1, '#eebbb0']] }
    : modern ? { type: 'linear', angle: 36, stops: [[0, '#eaf1da'], [1, '#b4d5bc']] }
    : night ? { type: 'radial', cx: .44, cy: .34, stops: [[0, '#3b385b'], [.5, '#24253e'], [1, '#10101d']] }
    : { type: 'radial', cx: .5, cy: .35, stops: [[0, '#fff8e5'], [1, '#e9d8b2']] };
  return {
    v: 1, w, h, bg: customPalette?.bg ?? bg,
    frame: !modern ? { kind: press ? 'inset' : night ? 'corners' : 'double', color: ruleColor, width: d * .0026, inset: d * .047 } : undefined,
    pattern: !customPalette ? { kind: night ? 'stars' : press ? 'grid' : modern ? 'dots' : 'stripes', color: ruleColor, opacity: night ? .17 : press || modern ? .10 : .035, scale: .75, seed: 56 } : undefined,
    elements: els,
    effects: night && !quiet ? [{ kind: 'shine', amount: .86 }, { kind: 'glitter', color: '#ead29d', amount: .52 }] : [],
    music, duration: 8,
  };
}
