import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Building2, Car, Home as HomeIcon, Scale } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { PriceGuideNote } from '@/components/PriceGuideView';
import { absoluteUrl, EMIRATES } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { aedShort, fetchPriceGuide } from '@/lib/price-guide';

export const metadata: Metadata = {
  title: 'UAE price guide: cars, rents and property prices',
  description: 'See what sellers are really asking for cars, rentals and homes across the UAE, from live and sold ads on Suqly. Free, updated every hour.',
  keywords: keywordsFor('price guide UAE', 'car prices UAE', 'rent prices Dubai', 'property prices UAE'),
  alternates: { canonical: absoluteUrl('/price-guide') },
};

export default async function PriceGuideHub() {
  const [motors, rent, sale] = await Promise.all([
    fetchPriceGuide('motors', {}),
    fetchPriceGuide('property', { purpose: 'rent' }),
    fetchPriceGuide('property', { purpose: 'sale' }),
  ]);
  const cards = [
    { href: '/price-guide/motors', icon: Car, title: 'Cars', note: 'By make, model and year', guide: motors, tone: 'from-blue-600 to-indigo-700' },
    { href: '/price-guide/property?purpose=rent', icon: HomeIcon, title: 'Rents', note: 'Yearly rent by area and bedrooms', guide: rent, tone: 'from-emerald-600 to-teal-700' },
    { href: '/price-guide/property?purpose=sale', icon: Building2, title: 'Homes for sale', note: 'Asking prices by area and bedrooms', guide: sale, tone: 'from-amber-500 to-orange-600' },
  ];

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Price guide' }]}
        title="UAE price guide"
        subtitle="What sellers are really asking, worked out from real ads. Check before you buy, rent or sell."
        icon={Scale}
        gradient="from-slate-700 to-gray-900"
        scope={{}}
        searchLabel="Search all ads"
      />
      <div className="max-w-6xl mx-auto space-y-8 px-4 py-8">
        <ul className="grid gap-5 md:grid-cols-3">
          {cards.map(({ href, icon: Icon, title, note, guide, tone }) => (
            <li key={href}>
              <Link href={href} className="group block h-full overflow-hidden rounded-3xl bg-white shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-1 hover:shadow-lg">
                <div className={`flex items-center gap-3 bg-linear-to-br ${tone} p-5 text-white`}>
                  <Icon className="h-7 w-7" aria-hidden="true" />
                  <span className="text-xl font-bold">{title}</span>
                </div>
                <div className="p-5">
                  {guide?.summary ? (
                    <>
                      <p className="text-sm text-gray-500">Typical asking price</p>
                      <p className="text-2xl font-extrabold text-gray-900">{aedShort(guide.summary.median)}</p>
                      <p className="text-sm text-gray-500">from {guide.summary.count.toLocaleString('en-US')} ads</p>
                    </>
                  ) : (
                    <p className="text-sm text-gray-500">Not enough ads yet for a typical price.</p>
                  )}
                  <p className="mt-3 flex items-center gap-1 font-semibold text-blue-700 group-hover:underline">{note} <ArrowRight className="h-4 w-4" aria-hidden="true" /></p>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {motors && motors.groups.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-gray-900">Car prices by make</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {motors.groups.map((g) => (
                <li key={g.key}>
                  <Link href={`/price-guide/motors?make=${encodeURIComponent(g.label)}`} className="inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 ring-1 ring-gray-200 hover:ring-blue-400">
                    {g.label} <span className="font-normal text-gray-500">· {aedShort(g.median)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="text-lg font-bold text-gray-900">Rents by emirate</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {EMIRATES.map((e) => {
              const g = rent?.groups.find((x) => x.key === e.slug);
              return (
                <li key={e.slug}>
                  <Link href={`/price-guide/property?purpose=rent&emirate=${e.slug}`} className="inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 ring-1 ring-gray-200 hover:ring-emerald-400">
                    {e.name}{g && <span className="font-normal text-gray-500"> · {aedShort(g.median)}/yr</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <PriceGuideNote windowDays={motors?.windowDays ?? 365} />
      </div>
      <Footer />
    </main>
  );
}
