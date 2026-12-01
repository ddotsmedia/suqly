import type { Metadata } from 'next';
import Link from 'next/link';
import { CATEGORY_FALLBACK, CATEGORY_STYLE } from '@/components/CategoriesGrid';
import { emirateGradient } from '@/components/EmiratesGrid';
import { Search, ShieldCheck, MapPin } from 'lucide-react';
import ArHeader from '@/components/ar/ArHeader';
import ArFooter from '@/components/ar/ArFooter';
import ArListingCards from '@/components/ar/ArListingCards';
import { AR, AR_CATEGORIES, AR_EMIRATES } from '@/i18n/ar';
import { bilingualAlternates } from '@/i18n/meta';
import { CATEGORIES, fetchListingsFiltered } from '@/lib/site';
import VoiceSearchButton from '@/components/VoiceSearchButton';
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
              <div className="relative flex min-w-0 flex-1">
                <input id="ar-hero-q" name="q" placeholder={AR.searchPlaceholder} className="min-w-0 flex-1 rounded-xl bg-white py-3 ps-4 pe-12 text-gray-900 shadow-md placeholder:text-gray-400" />
                <VoiceSearchButton lang="ar-AE" label="البحث بالصوت" listeningLabel="جارٍ الاستماع… اضغط للإيقاف" className="absolute end-2 top-1/2 -translate-y-1/2" />
              </div>
              <button className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 font-bold text-gray-900"><Search className="h-4 w-4" aria-hidden="true" />{AR.search}</button>
            </form>
            <Link href="/sell" className="mt-4 inline-block rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25">{AR.postAd}</Link>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8" aria-labelledby="ar-cats">
          <h2 id="ar-cats" className="mb-4 text-xl font-bold text-gray-900">{AR.categories}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CATEGORIES.map((c) => {
              const style = CATEGORY_STYLE[c.slug] ?? CATEGORY_FALLBACK;
              return (
                <li key={c.slug}>
                  <Link href={`/ar/categories/${c.slug}`} className={`group relative flex h-full items-start gap-3 overflow-hidden rounded-2xl bg-linear-to-br ${style.tile} p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg`}>
                    <style.icon className="pointer-events-none absolute -bottom-4 -start-4 h-24 w-24 text-white/15" aria-hidden="true" />
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30"><style.icon className="h-6 w-6" aria-hidden="true" /></span>
                    <span><span className="block font-bold">{AR_CATEGORIES[c.slug].name}</span><span className="mt-1 block text-sm text-white/85">{AR_CATEGORIES[c.slug].description}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mx-auto max-w-7xl px-4" aria-labelledby="ar-emirates">
          <h2 id="ar-emirates" className="mb-4 text-xl font-bold text-gray-900">{AR.emirates}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(AR_EMIRATES).map(([slug, name]) => (
              <li key={slug}>
                <Link href={`/ar/emirates/${slug}`} className={`relative flex h-20 items-end overflow-hidden rounded-2xl bg-linear-to-br ${emirateGradient(slug)} p-3 font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg`}>
                  <MapPin className="pointer-events-none absolute -end-2 -top-2 h-14 w-14 text-white/15" aria-hidden="true" />
                  {name}
                </Link>
              </li>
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
