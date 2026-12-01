'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CirclePlus, Globe, Search } from 'lucide-react';
import { AR, AR_CATEGORIES, englishPathFor } from '@/i18n/ar';
import VoiceSearchButton from '@/components/VoiceSearchButton';
import { CATEGORIES } from '@/lib/site';

export default function ArHeader() {
  const pathname = usePathname() ?? '/ar';
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link href="/ar" className="text-2xl font-bold text-transparent bg-clip-text bg-linear-to-l from-blue-600 to-fuchsia-600">{AR.siteName}</Link>
        <Link href="/ar/search" className="ms-auto inline-flex h-10 w-10 items-center justify-center rounded-lg ring-1 ring-gray-200 sm:hidden" aria-label={AR.search}>
          <Search className="h-5 w-5" aria-hidden="true" />
        </Link>
        <form action="/ar/search" role="search" className="relative ms-auto hidden max-w-md flex-1 sm:block">
          <label htmlFor="ar-header-q" className="sr-only">{AR.search}</label>
          <input id="ar-header-q" name="q" placeholder={AR.searchPlaceholder} className="w-full rounded-lg border border-gray-300 py-2 ps-3 pe-10 text-sm" />
          <VoiceSearchButton lang="ar-AE" label="البحث بالصوت" listeningLabel="جارٍ الاستماع… اضغط للإيقاف" className="absolute end-1 top-1/2 -translate-y-1/2" />
        </form>
        <Link href={englishPathFor(pathname)} hrefLang="en" lang="en" className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50">
          <Globe className="h-4 w-4" aria-hidden="true" />{AR.english}
        </Link>
        <Link href="/ar/auth" className="hidden rounded-lg px-2 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 sm:inline-block">{AR.signIn}</Link>
        <Link href="/sell" className="hidden items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-amber-300 sm:inline-flex">
          <CirclePlus className="h-4 w-4" aria-hidden="true" />{AR.postAd}
        </Link>
      </div>
      <nav aria-label={AR.categories} className="mx-auto max-w-7xl px-4 pb-2">
        <ul className="flex gap-1 overflow-x-auto">
          {CATEGORIES.map((c) => {
            const href = `/ar/categories/${c.slug}`;
            return (
              <li key={c.slug}>
                <Link href={href} aria-current={pathname === href ? 'page' : undefined} className={`inline-block whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${pathname === href ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}>
                  {AR_CATEGORIES[c.slug].name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
