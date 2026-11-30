import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, ShieldCheck } from 'lucide-react';
import ArHeader from '@/components/ar/ArHeader';
import ArFooter from '@/components/ar/ArFooter';
import ArListingCards from '@/components/ar/ArListingCards';
import { AR, AR_CATEGORIES, AR_EMIRATES } from '@/i18n/ar';
import { bilingualAlternates } from '@/i18n/meta';
import { CATEGORIES, fetchListingsFiltered } from '@/lib/site';
import HeroBackdrop from '@/components/HeroBackdrop';

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: 'سوقلي | إعلانات مبوبة مجانية في الإمارات: سيارات، عقارات، وظائف' },
  description: 'بيع واشترِ مجاناً في دبي وأبوظبي والشارقة وجميع الإمارات: سيارات مستعملة، شقق للإيجار، وظائف، خدمات وأثاث وهواتف. تواصل مباشرة مع البائع على سوقلي.',
  alternates: bilingualAlternates('/', 'ar'),
  openGraph: { locale: 'ar_AE' },
};

export default async function ArabicHome() {
  const latest = await fetchListingsFiltered({}, 12);
  return (
    <>
      <ArHeader />
      <main>
        <section className="relative isolate overflow-hidden bg-linear-to-bl from-blue-600 via-indigo-600 to-fuchsia-600 px-4 py-12 text-white">
        <HeroBackdrop />
          <div className="mx-auto max-w-4xl">
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{AR.heroTitle}</h1>
            <p className="mt-3 max-w-2xl text-lg text-blue-50">{AR.heroSubtitle}</p>
            <form action="/ar/search" role="search" className="mt-6 flex max-w-2xl gap-2">
              <label htmlFor="ar-hero-q" className="sr-only">{AR.search}</label>
              <input id="ar-hero-q" name="q" placeholder={AR.searchPlaceholder} className="min-w-0 flex-1 rounded-xl px-4 py-3 text-gray-900" />
              <button className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 font-bold text-gray-900"><Search className="h-4 w-4" aria-hidden="true" />{AR.search}</button>
            </form>
            <Link href="/sell" className="mt-4 inline-block rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25">{AR.postAd}</Link>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8" aria-labelledby="ar-cats">
          <h2 id="ar-cats" className="mb-4 text-xl font-bold text-gray-900">{AR.categories}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={`/ar/categories/${c.slug}`} className="block h-full rounded-2xl bg-white p-4 ring-1 ring-gray-200 hover:ring-blue-400">
                  <span className="font-bold text-gray-900">{AR_CATEGORIES[c.slug].name}</span>
                  <span className="mt-1 block text-sm text-gray-600">{AR_CATEGORIES[c.slug].description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-7xl px-4" aria-labelledby="ar-emirates">
          <h2 id="ar-emirates" className="mb-4 text-xl font-bold text-gray-900">{AR.emirates}</h2>
          <ul className="flex flex-wrap gap-2">
            {Object.entries(AR_EMIRATES).map(([slug, name]) => (
              <li key={slug}><Link href={`/ar/emirates/${slug}`} className="inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 ring-1 ring-gray-200 hover:ring-blue-400">{name}</Link></li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8" aria-labelledby="ar-latest">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 id="ar-latest" className="text-xl font-bold text-gray-900">{AR.latest}</h2>
            <Link href="/ar/search" className="text-sm font-semibold text-blue-700">{AR.seeAll}</Link>
          </div>
          <ArListingCards listings={latest} />
          <p className="mt-6 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{AR.safety} <Link href="/safety" className="font-semibold underline">{AR.safetyLink}</Link></span>
          </p>
          <p className="mt-3 text-xs text-gray-500">{AR.englishNote}</p>
        </section>
      </main>
      <ArFooter />
    </>
  );
}
