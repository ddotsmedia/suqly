import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Crown, MapPin, Store } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import { CATEGORY_FALLBACK, CATEGORY_STYLE } from '@/components/CategoriesGrid';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { absoluteUrl, CATEGORIES, EMIRATES, findCategory, findEmirate } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { fetchStores, initials } from '@/lib/stores';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Stores and dealers in the UAE',
  description: 'Browse shops, car dealers and property agents selling on Suqly across Dubai, Abu Dhabi, Sharjah and the rest of the UAE.',
  keywords: keywordsFor('car dealers UAE', 'shops Dubai', 'property agents UAE', 'online stores UAE'),
  alternates: { canonical: absoluteUrl('/stores') },
};

export default async function StoresPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const emirate = sp.emirate && findEmirate(sp.emirate) ? sp.emirate : undefined;
  const category = sp.category && findCategory(sp.category) ? sp.category : undefined;
  const stores = await fetchStores({ emirate, category });
  const link = (patch: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const next = { emirate, category, ...patch };
    for (const [k, v] of Object.entries(next)) if (v) q.set(k, v);
    return q.size ? `/stores?${q}` : '/stores';
  };
  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'bg-gray-900 text-white shadow' : 'bg-white text-gray-700 ring-1 ring-gray-200 hover:ring-gray-400'}`;

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Stores' }]}
        title="Stores and dealers"
        subtitle="Shops, car dealers and agents with several live ads. Verified stores are shown first."
        icon={Store}
        gradient="from-fuchsia-600 to-purple-700"
        scope={{}}
        searchLabel="Search all ads"
      />
      <section className="max-w-6xl mx-auto px-4 pt-8 space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter by category">
          <Link href={link({ category: undefined })} className={chip(!category)}>All categories</Link>
          {CATEGORIES.map((c) => <Link key={c.slug} href={link({ category: c.slug })} className={chip(category === c.slug)}>{c.name}</Link>)}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter by emirate">
          <Link href={link({ emirate: undefined })} className={chip(!emirate)}>All emirates</Link>
          {EMIRATES.map((e) => <Link key={e.slug} href={link({ emirate: e.slug })} className={chip(emirate === e.slug)}>{e.name}</Link>)}
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 py-8">
        {stores.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center shadow-xs ring-1 ring-gray-100">
            <Store className="mx-auto h-10 w-10 text-purple-400" aria-hidden="true" />
            <p className="mt-3 font-semibold text-gray-900">No stores here yet</p>
            <p className="mt-1 text-sm text-gray-500">Sellers with three or more live ads appear here automatically.</p>
            <Link href="/sell/new" className="mt-5 inline-flex rounded-xl bg-purple-600 px-5 py-2.5 font-semibold text-white">Start selling</Link>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((s) => {
              const style = (s.topCategory && CATEGORY_STYLE[s.topCategory]) || CATEGORY_FALLBACK;
              return (
                <li key={s.id}>
                  <Link href={`/stores/${s.id}`} className="group block overflow-hidden rounded-3xl bg-white shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-1 hover:shadow-lg">
                    <div className={`relative h-28 bg-linear-to-br ${style.tile}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {s.coverImage && <img src={s.coverImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" loading="lazy" />}
                    </div>
                    <div className="relative px-5 pb-5">
                      <span className="-mt-8 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white text-xl font-bold text-purple-700 shadow-md ring-4 ring-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {s.avatarUrl ? <img src={s.avatarUrl} alt="" className="h-full w-full object-cover" /> : initials(s.displayName)}
                      </span>
                      <p className="mt-3 flex items-center gap-1.5 text-lg font-bold text-gray-900 group-hover:text-purple-700">
                        {s.displayName}
                        {s.verified && <BadgeCheck className="h-5 w-5 text-emerald-600" aria-label="Verified" />}
                        {s.premium && <Crown className="h-4 w-4 text-amber-500" aria-label="Premium" />}
                      </p>
                      {s.bio && <p className="mt-1 text-sm text-gray-600 line-clamp-2">{s.bio}</p>}
                      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
                        <span className="font-semibold text-gray-800">{s.listingsCount} live ads</span>
                        {s.topCategory && <span>{findCategory(s.topCategory)?.name}</span>}
                        {s.emirates.length > 0 && (
                          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{s.emirates.map((e) => findEmirate(e)?.name ?? e).join(', ')}</span>
                        )}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <Footer />
    </main>
  );
}
