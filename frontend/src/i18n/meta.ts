import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';

// hreflang pair for a page that exists in both languages: /x (en) and /ar/x (ar).
export function bilingualAlternates(enPath: string, lang: 'en' | 'ar'): Metadata['alternates'] {
  const arPath = enPath === '/' ? '/ar' : `/ar${enPath}`;
  return {
    canonical: absoluteUrl(lang === 'ar' ? arPath : enPath),
    languages: { en: absoluteUrl(enPath), ar: absoluteUrl(arPath), 'x-default': absoluteUrl(enPath) },
  };
}
