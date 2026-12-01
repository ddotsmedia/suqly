// Tags text as Arabic or English from the letters it uses. Free and instant: no model, no API.
// Suqly ads are almost all Arabic or English, so the writing system is a reliable signal.

export type AdLang = 'ar' | 'en';

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/g;
const LATIN = /[A-Za-zÀ-ɏ]/g;

/** 'ar' or 'en' when most letters are Arabic or Latin; null for empty or other scripts. */
export function textLang(text: string | null | undefined): AdLang | null {
  const t = text ?? '';
  const ar = t.match(ARABIC)?.length ?? 0;
  const lat = t.match(LATIN)?.length ?? 0;
  if (ar + lat < 3) return null;
  return ar > lat ? 'ar' : 'en';
}

/** lang/dir attributes for a block of ad text, so Arabic text in an English page reads right to left. */
export function langAttrs(text: string | null | undefined): { lang?: AdLang; dir: 'rtl' | 'ltr' | 'auto' } {
  const lang = textLang(text);
  if (!lang) return { dir: 'auto' };
  return { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' };
}
