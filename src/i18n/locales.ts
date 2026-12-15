/**
 * Launch locales. English is the default and lives at the root (no prefix).
 * Do NOT add Ukrainian (owner decision, see docs/adr/0004-locales.md).
 */
export interface LocaleInfo {
  /** URL segment (lower-case). Empty for the default locale. */
  code: string;
  /** BCP 47 tag used for <html lang> and hreflang. */
  tag: string;
  /** Native language name, shown in the language switcher. */
  name: string;
  dir: 'ltr' | 'rtl';
  /** Open Graph locale. */
  og: string;
}

export const LOCALES: LocaleInfo[] = [
  { code: 'en', tag: 'en', name: 'English', dir: 'ltr', og: 'en_US' },
  { code: 'es', tag: 'es', name: 'Español', dir: 'ltr', og: 'es_ES' },
  { code: 'pt-br', tag: 'pt-BR', name: 'Português (Brasil)', dir: 'ltr', og: 'pt_BR' },
  { code: 'fr', tag: 'fr', name: 'Français', dir: 'ltr', og: 'fr_FR' },
  { code: 'de', tag: 'de', name: 'Deutsch', dir: 'ltr', og: 'de_DE' },
  { code: 'it', tag: 'it', name: 'Italiano', dir: 'ltr', og: 'it_IT' },
  { code: 'ru', tag: 'ru', name: 'Русский', dir: 'ltr', og: 'ru_RU' },
  { code: 'tr', tag: 'tr', name: 'Türkçe', dir: 'ltr', og: 'tr_TR' },
  { code: 'ar', tag: 'ar', name: 'العربية', dir: 'rtl', og: 'ar_AR' },
  { code: 'hi', tag: 'hi', name: 'हिन्दी', dir: 'ltr', og: 'hi_IN' },
  { code: 'id', tag: 'id', name: 'Bahasa Indonesia', dir: 'ltr', og: 'id_ID' },
  { code: 'ja', tag: 'ja', name: '日本語', dir: 'ltr', og: 'ja_JP' },
  { code: 'ko', tag: 'ko', name: '한국어', dir: 'ltr', og: 'ko_KR' },
  { code: 'zh-hans', tag: 'zh-Hans', name: '简体中文', dir: 'ltr', og: 'zh_CN' },
  { code: 'vi', tag: 'vi', name: 'Tiếng Việt', dir: 'ltr', og: 'vi_VN' },
  { code: 'pl', tag: 'pl', name: 'Polski', dir: 'ltr', og: 'pl_PL' },
  { code: 'th', tag: 'th', name: 'ไทย', dir: 'ltr', og: 'th_TH' },
  { code: 'nl', tag: 'nl', name: 'Nederlands', dir: 'ltr', og: 'nl_NL' },
];

export const DEFAULT_LOCALE = 'en';
export type Lang = (typeof LOCALES)[number]['code'];
export const LANGS = LOCALES.map((l) => l.code);

export function locale(code: string): LocaleInfo {
  const l = LOCALES.find((x) => x.code === code);
  if (!l) throw new Error(`Unknown locale ${code}`);
  return l;
}

/** Prefix a site path ("/cards/birthday/") with the locale segment. */
export function localizePath(path: string, lang: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return lang === DEFAULT_LOCALE ? clean : `/${lang}${clean}`;
}
