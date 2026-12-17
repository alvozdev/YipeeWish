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
const OCCASION_ART = new Set([
  'belated-birthday', 'anniversary', 'engagement', 'baby-shower', 'thank-you', 'get-well', 'apology',
  'womens-day', 'name-day', 'earth-day', 'thinking-of-you', 'valentines-day', 'sending-hugs',
  'galentines-day', 'nurses-day', 'doctors-day', 'congratulations', 'dussehra', 'friendship', 'farewell',
  'st-patricks-day', 'blessed-sunday', 'navratri', 'cheer-up', 'eid-al-fitr', 'eid-al-adha',
  'good-evening', 'have-a-nice-day', 'australia-day', 'happy-weekend', 'happy-friday', 'april-fools',
  'fathers-day', 'first-communion', 'bat-mitzvah', 'ganesh-chaturthi',
]);
export const premiumMotif = (slug: string) => OCCASION_ART.has(slug) ? `folio-occasions/${slug}` : ART.get(slug);

/** A second, larger element in a recipient edition changes the illustration,
 * not just its typographic dedication. Each relationship gets its own pairing. */
const RECIPIENT_ART: Record<string, { art: string; paper: string; ink: string }> = {
  mom: { art: 'atelier/botanical-bouquet', paper: '#f1d5da', ink: '#79545e' },
  dad: { art: 'folio-occasions/fathers-day', paper: '#e2e7df', ink: '#4f6a63' },
  wife: { art: 'folio-occasions/anniversary', paper: '#f2d4d3', ink: '#8a5357' },
  husband: { art: 'atelier/interlocking-rings', paper: '#dadfec', ink: '#495877' },
  girlfriend: { art: 'folio-occasions/valentines-day', paper: '#ebd5e0', ink: '#81576c' },
  boyfriend: { art: 'folio-occasions/good-evening', paper: '#e9d9cf', ink: '#795645' },
  friend: { art: 'folio-occasions/friendship', paper: '#dfe9d5', ink: '#556d50' },
  'best-friend': { art: 'folio-occasions/galentines-day', paper: '#efdcc4', ink: '#845a46' },
  sister: { art: 'folio-occasions/womens-day', paper: '#e6d8ef', ink: '#6a507e' },
  brother: { art: 'folio/kite', paper: '#dae8ed', ink: '#4a6470' },
  grandma: { art: 'folio-occasions/get-well', paper: '#f3dfc6', ink: '#815a46' },
  grandpa: { art: 'folio-occasions/name-day', paper: '#e8dcc4', ink: '#706046' },
  son: { art: 'folio/plane', paper: '#ccdee9', ink: '#43687e' },
  daughter: { art: 'folio-occasions/have-a-nice-day', paper: '#f0ddd3', ink: '#835548' },
  kid: { art: 'folio-occasions/april-fools', paper: '#f4e6b9', ink: '#806333' },
  coworker: { art: 'folio/case', paper: '#dce5de', ink: '#506658' },
  boss: { art: 'atelier/academic-laurel', paper: '#dfdde4', ink: '#665973' },
  team: { art: 'folio-occasions/congratulations', paper: '#d8e6db', ink: '#4e6854' },
  teacher: { art: 'folio/book', paper: '#ebe0ca', ink: '#79634f' },
};


const colorways: Record<PremiumStyle, [string, string, string, string]> = {
  engraving: ['#faf4e8', '#40322e', '#94614c', '#e8d5b8'],
  letterpress: ['#efe4df', '#512a2a', '#905449', '#f9efdd'],
  modernist: ['#e2e9db', '#273a31', '#576c50', '#f9f1db'],
  nocturne: ['#252832', '#f8eedc', '#d1b180', '#f1dfb7'],
};

type PaperFamily = {
  light: string; shade: string; ink: string; accent: string; dusk: string; night: string;
  texture: 'stripes' | 'grid' | 'dots' | 'stars' | 'bokeh';
  composition: 'botanical' | 'diagonal' | 'portrait';
};
const papers: [string, PaperFamily][] = [
  ['good-morning good-afternoon have-a-nice-day happy-monday', { light:'#fff3d3', shade:'#e6b383', ink:'#513320', accent:'#9a5b36', dusk:'#624330', night:'#291c1b', texture:'stripes', composition:'diagonal' }],
  ['good-evening good-night mid-autumn-festival lantern-festival', { light:'#eeedf7', shade:'#b4b5d4', ink:'#36354f', accent:'#625f84', dusk:'#434367', night:'#15162e', texture:'stars', composition:'portrait' }],
  ['anniversary wedding engagement love valentines-day galentines-day friendship sending-hugs', { light:'#fff2ed', shade:'#e4b5c0', ink:'#572f3c', accent:'#8e4f63', dusk:'#6b3746', night:'#2d1828', texture:'dots', composition:'botanical' }],
  ['earth-day mothers-day nowruz songkran easter vesak thank-you name-day', { light:'#f4edce', shade:'#bbd0aa', ink:'#354233', accent:'#556b4c', dusk:'#354c48', night:'#172820', texture:'stripes', composition:'botanical' }],
  ['birthday belated-birthday graduation congratulations promotion quinceanera happy-friday april-fools childrens-day new-year', { light:'#fdf0d9', shade:'#dea7a2', ink:'#542d37', accent:'#8e4a52', dusk:'#6b3b4d', night:'#291a37', texture:'dots', composition:'diagonal' }],
  ['dussehra navratri diwali ganesh-chaturthi lunar-new-year holi makar-sankranti raksha-bandhan', { light:'#fef2cc', shade:'#e5a46f', ink:'#573729', accent:'#9a5133', dusk:'#704330', night:'#341f2a', texture:'grid', composition:'diagonal' }],
  ['eid-al-fitr eid-al-adha ramadan jumma-mubarak christmas orthodox-christmas hanukkah kwanzaa blessed-sunday bar-mitzvah bat-mitzvah first-communion baptism', { light:'#f4efdb', shade:'#aac7c3', ink:'#2a4445', accent:'#4a6b69', dusk:'#285654', night:'#112a32', texture:'stars', composition:'portrait' }],
  ['farewell bon-voyage australia-day fathers-day retirement happy-weekend new-job', { light:'#edecdd', shade:'#b3c5d8', ink:'#304254', accent:'#4d647e', dusk:'#36506c', night:'#192737', texture:'grid', composition:'diagonal' }],
  ['sympathy thinking-of-you get-well apology miss-you', { light:'#f6eee5', shade:'#c9c5d0', ink:'#433e48', accent:'#665d70', dusk:'#50465b', night:'#272331', texture:'bokeh', composition:'portrait' }],
];
const paperByOccasion = new Map(papers.flatMap(([slugs, paper]) => slugs.split(' ').map((slug) => [slug, paper] as const)));

/**
 * Four different little stage productions. Decorations are regular v1
 * layers, so the same timing plays in editor, delivery and exported video.
 * The last pose also makes a complete PNG or printable card.
 */
export function premiumScene(
  style: PremiumStyle, motif: string, input: { headline: string; subline: string; lang: string; format?: FormatId; recipient?: string; occasion?: string }, music?: string, customPalette?: Palette,
): Scene {
  const { w, h } = FORMATS[input.format ?? 'card'];
  const d = Math.min(w, h), wide = w > h * 1.2;
  const [, defaultInk, accent] = colorways[style];
  const palette = input.occasion ? paperByOccasion.get(input.occasion) : undefined;
  const press = style === 'letterpress', modern = style === 'modernist', night = style === 'nocturne';
  const ink = night ? defaultInk : palette?.ink ?? defaultInk;
  const quiet = motif === 'atelier/olive-branch';
  const script = LANG_SCRIPT[input.lang] ?? 'latin';
  const recipient = input.recipient && Object.hasOwn(RECIPIENT_ART, input.recipient) ? RECIPIENT_ART[input.recipient] : undefined;
  const posture = palette?.composition ?? 'botanical';
  const artworkX = w * (wide ? .263 : press ? .43 : modern && posture === 'diagonal' ? .58 : .5);
  const artworkY = h * (wide ? .47 : .313);
  const textX = w * (wide ? .69 : modern ? .47 : .5);
  const headlineY = h * (wide ? .405 : .647);
  const sublineY = h * (wide ? .655 : .836);
  // Keep the animated art envelope inside the frame and clear of the first
  // text zone on square and wide exports as well as portrait cards.
  const size = wide ? d * .56 : Math.min(d * .61, h * .365);
  const textWidth = w * (wide ? .48 : .83);
  const ruleColor = customPalette?.accent ?? (night ? accent : recipient?.ink ?? palette?.accent ?? accent);
  const els: El[] = [];
  const art = (id: string, file: string, x: number, y: number, dim: number, anim: El['anim'], opts: Partial<Pick<El, 'rot' | 'flipX' | 'opacity' | 'z'>> = {}) => {
    els.push({ type: 'sticker', id, src: `/stickers/${file}.svg`, x, y, w: dim, h: dim, anim, ...opts });
  };
  const plate = (id: string, x: number, y: number, width: number, height: number, color: string, anim: El['anim'], rot = 0) =>
    els.push({ type: 'shape', id, shape: 'rect', x, y, w: width, h: height, rot, radius: d * .017, fill: { type: 'solid', color }, anim });
  const rule = (id: string, x: number, y: number, width: number, delay: number) =>
    els.push({ type: 'shape', id, shape: 'line', x, y, w: width, h: d * .0028, fill: { type: 'solid', color: ruleColor }, anim: { in: 'unfold', delay, dur: .8 } });
  const mount = `studio/${style}`;
  const motifX = artworkX - (recipient ? size * .13 : 0);
  const motifY = artworkY - (recipient ? size * .065 : 0);
  if (style === 'engraving') {
    // Copperplate opens from its spine; leaves climb out in two passes.
    if (posture === 'botanical') {
      art('engraving-left', 'studio-motion/fern', artworkX - size * .305, artworkY + size * .12, size * .76,
        { in: 'unfold', delay: .17, dur: 1.5, loop: 'swing' }, { rot: -17, z: .18 });
      art('engraving-right', 'studio-motion/fern', artworkX + size * .305, artworkY + size * .12, size * .76,
        { in: 'unfold', delay: .43, dur: 1.5, loop: 'swing' }, { rot: 17, flipX: true, z: .18 });
    } else if (posture === 'diagonal') {
      plate('engraving-band', artworkX - size * .05, artworkY + size * .05, size * .91, size * .24, palette?.shade ?? '#e8d5b8',
        { in: 'slide', delay: .15, dur: .82 }, -17);
    } else {
      rule('plate-top-amble', artworkX, artworkY - size * .38, size * .65, .14);
      rule('plate-bottom-amble', artworkX, artworkY + size * .38, size * .65, .33);
    }
    art('artwork-mount', mount, artworkX, artworkY, size * .87, { in: 'unfold', delay: .06, dur: 1.1 }, { z: .35 });
    art('main', motif, motifX, motifY, size * (recipient ? .53 : .64), { in: 'blur', delay: .58, dur: 1.1 }, { z: .65 });
    rule('plate-rule', textX, h * (wide ? .535 : .745), d * .23, .8);
  } else if (press) {
    // Offset papers snap into register, and the printed label drops on last.
    plate('press-shadow', artworkX + size * .21, artworkY + size * .09, size * .69, size * .55, palette?.accent ?? '#a44743',
      { in: 'slide', delay: .04, dur: .46, loop: 'swing' }, 14);
    plate('press-paper', artworkX - size * .12, artworkY - size * .05, size * .74, size * .59, palette?.light ?? '#f8dfab',
      { in: 'flip', delay: .29, dur: .65, loop: 'hover3d' }, -16);
    art('press-register', 'studio-motion/register', artworkX + size * .26, artworkY - size * .18, size * .60,
      { in: 'pop', delay: .59, dur: .45, loop: 'wiggle' }, { rot: 14, z: .3 });
    art('artwork-mount', mount, artworkX, artworkY, size, { in: 'tilt', delay: .4, dur: .73 }, { z: .44 });
    art('main', motif, motifX, motifY, size * (recipient ? .52 : .63), { in: 'drop', delay: .63, dur: .55 }, { z: .7 });
    rule('press-rule', textX, h * (wide ? .54 : .75), d * .39, .43);
  } else if (modern) {
    // The Bauhaus disc turns while signed geometry orbits it in the opposite visual beat.
    if (posture === 'diagonal') {
      plate('folio-corner', artworkX - size * .23, artworkY - size * .05, size * .80, size * .58, palette?.shade ?? '#b4d5bc',
        { in: 'slide', delay: .12, dur: .69 }, -13);
      art('orbital-register', 'studio-motion/register', artworkX + size * .28, artworkY + size * .11, size * .61,
        { in: 'pop', delay: .34, dur: .56, loop: 'wiggle' }, { z: .19 });
    } else {
      art('orbital-geometry', 'studio-motion/orbit', artworkX, artworkY, size * (posture === 'botanical' ? 1.13 : .98),
        { in: 'spin', delay: .02, dur: .8, loop: 'spin' }, { z: .19 });
    }
    art('artwork-mount', mount, artworkX, artworkY, size * .89,
      { in: 'zoom', delay: .18, dur: .65, loop: 'hover3d' }, { z: .51 });
    art('main', motif, motifX, motifY, size * (recipient ? .54 : .63), { in: 'pop', delay: .43, dur: .55, loop: 'float' }, { z: .72 });
    rule('index-top', w * .5, h * .085, w * .8, .04);
    rule('index-bottom', w * .5, h * .913, w * .8, .21);
  } else {
    // Observatory dial: slow revolving constellations and a gilded object
    // lifting forward into the light. Glints cross the moving medallion.
    art('celestial-orbit', 'studio-motion/stars', artworkX, artworkY, size * 1.24,
      { in: 'zoom', delay: 0, dur: 1.3, loop: 'spin' }, { z: .18, opacity: .8 });
    art('artwork-mount', mount, artworkX, artworkY, size,
      { in: 'rise3d', delay: .24, dur: 1.18, loop: 'hover3d' }, { z: .48 });
    art('main', motif, motifX, motifY, size * (recipient ? .52 : .61),
      { in: 'rise3d', delay: .31, dur: 1.18, loop: 'hover3d' }, { z: .7 });
    art('north-light', 'studio-motion/star', artworkX - size * .36, artworkY - size * .28, size * .19,
      { in: 'pop', delay: .57, dur: .6, loop: 'shimmer' }, { z: .85 });
    art('south-light', 'studio-motion/star', artworkX + size * .4, artworkY + size * .27, size * .14,
      { in: 'pop', delay: .88, dur: .65, loop: 'shimmer' }, { z: .86 });
    rule('gilt-rule', textX, h * (wide ? .535 : .75), d * .19, .97);
  }
  if (recipient) {
    const source = recipient.art === motif ? 'folio/star' : recipient.art;
    const cx = artworkX + size * .29, cy = artworkY + size * .135;
    const tilt = press ? 11 : modern ? -5 : 6;
    plate('recipient-medallion', cx, cy, size * .37, size * .39, recipient.paper,
      { in: press ? 'flip' : 'rise', delay: .79, dur: .84 }, tilt);
    art('recipient-artwork', source, cx, cy, size * .365,
      { in: modern ? 'pop' : 'unfold', delay: .91, dur: .75 }, { rot: tilt, z: .78 });
  }
  const text = (id: string, value: string, y: number, main: boolean): TextEl => ({
    type: 'text', id, role: id, text: value, x: textX, y, w: textWidth, h: h * (main ? (wide ? .22 : .19) : .14),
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
  const editionPaper: Scene['bg'] = !palette ? bg : night
    ? { type: 'radial', cx: .43, cy: .32, stops: [[0, palette.dusk], [1, palette.night]] }
    : press || modern
      ? { type: 'linear', angle: press ? 152 : posture === 'diagonal' ? 35 : 100, stops: [[0, palette.light], [1, palette.shade]] }
      : { type: 'radial', cx: .49, cy: .32, stops: [[0, palette.light], [1, palette.shade]] };
  return {
    v: 1, w, h, bg: customPalette?.bg ?? (recipient && !night
      ? { type: 'radial', cx: .46, cy: .31, stops: [[0, palette?.light ?? '#fff8ec'], [1, recipient.paper]] } : editionPaper),
    frame: !modern ? { kind: press ? 'inset' : night ? 'corners' : 'double', color: ruleColor, width: d * .0026, inset: d * .047 } : undefined,
    pattern: !customPalette ? { kind: night ? 'stars' : palette?.texture ?? (press ? 'grid' : modern ? 'dots' : 'stripes'), color: ruleColor, opacity: night ? .17 : press || modern ? .10 : .035, scale: .75, seed: [...motif].reduce((n, c) => (n * 33 + c.charCodeAt(0)) >>> 0, 5381) } : undefined,
    elements: els,
    effects: night && !quiet ? [{ kind: 'shine', amount: .86 }, { kind: 'glitter', color: '#ead29d', amount: .52 }] : [],
    music, duration: 8,
  };
}
