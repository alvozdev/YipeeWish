import registry from '../data/fonts.json';

export interface FontInfo {
  id: string;
  pkg: string;
  family: string;
  label: string;
  cat: 'serif' | 'sans' | 'script' | 'hand' | 'display';
  scripts: string[];
  weights: number[];
}

export const FONTS = registry as FontInfo[];
const byId = new Map(FONTS.map((f) => [f.id, f]));

const FALLBACK: Record<FontInfo['cat'], string> = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  script: '"Segoe Script", "Brush Script MT", cursive',
  hand: '"Comic Sans MS", "Segoe Print", cursive',
  display: 'system-ui, Impact, sans-serif',
};

/** CSS font-family stack for a font id (works for canvas ctx.font too). */
export function fontStack(id: string): string {
  const f = byId.get(id);
  if (!f) return FALLBACK.sans;
  return `"${f.family}", ${FALLBACK[f.cat]}`;
}

export function fontInfo(id: string): FontInfo | undefined {
  return byId.get(id);
}

/** Script a piece of text needs, for filtering the font picker. */
export function detectScript(text: string): string {
  if (/[؀-ۿ]/.test(text)) return 'arabic';
  if (/[ऀ-ॿ]/.test(text)) return 'devanagari';
  if (/[฀-๿]/.test(text)) return 'thai';
  if (/[぀-ヿ]/.test(text)) return 'japanese';
  if (/[가-힯]/.test(text)) return 'korean';
  if (/[一-鿿]/.test(text)) return 'chinese';
  if (/[Ѐ-ӿ]/.test(text)) return 'cyrillic';
  if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(text)) return 'vietnamese';
  return 'latin';
}

/** Script per site language (for picking template fonts per locale). */
export const LANG_SCRIPT: Record<string, string> = {
  en: 'latin', es: 'latin', 'pt-br': 'latin', fr: 'latin', de: 'latin', it: 'latin', tr: 'latin',
  id: 'latin', pl: 'latin', nl: 'latin', vi: 'vietnamese', ru: 'cyrillic', ar: 'arabic', hi: 'devanagari',
  ja: 'japanese', ko: 'korean', 'zh-hans': 'chinese', th: 'thai',
};

/** Fallback font per script when a template font can't render the language. */
export const SCRIPT_FONTS: Record<string, { display: string; body: string; script: string }> = {
  latin: { display: 'lobster', body: 'nunito', script: 'pacifico' },
  vietnamese: { display: 'lobster', body: 'nunito', script: 'pacifico' },
  cyrillic: { display: 'lobster', body: 'nunito', script: 'marck' },
  arabic: { display: 'lalezar', body: 'cairo', script: 'amiri' },
  devanagari: { display: 'yatra', body: 'hind', script: 'baloo' },
  thai: { display: 'mitr', body: 'kanit', script: 'mitr' },
  japanese: { display: 'zenmaru', body: 'zenmaru', script: 'zenmaru' },
  korean: { display: 'jua', body: 'jua', script: 'jua' },
  chinese: { display: 'zcool', body: 'zcool', script: 'zcool' },
};

/** Pick a font that supports `script`, preferring `id`, else a role match. */
export function fontForScript(id: string, script: string): string {
  const f = byId.get(id);
  if (f && f.scripts.includes(script)) return id;
  const set = SCRIPT_FONTS[script] ?? SCRIPT_FONTS.latin;
  const role = !f ? 'body' : f.cat === 'script' || f.cat === 'hand' ? 'script' : f.cat === 'sans' ? 'body' : 'display';
  return set[role];
}

/** Browser-only: make sure the faces used by a scene are loaded before drawing. */
export async function ensureFonts(ids: string[], sample = 'Aa'): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(
    [...new Set(ids)].flatMap((id) => {
      const f = byId.get(id);
      if (!f) return [];
      return f.weights.map((w) => document.fonts.load(`${w} 40px "${f.family}"`, sample).catch(() => undefined));
    }),
  );
}
