import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Car } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, EMIRATES } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { BODY_SEO, BODY_SLUGS } from '@/lib/seo-keywords';
import { CAR_MAKES, makeSlug } from '@/lib/verticals';

export const metadata: Metadata = {
  title: 'Used cars for sale in the UAE: Dubai, Abu Dhabi & Sharjah',
  description: 'Used and new cars for sale across Dubai, Abu Dhabi, Sharjah and the UAE. Filter by make, model, year, mileage and price, check fair prices, and sell your car free.',
  keywords: keywordsFor('used cars UAE', 'cars for sale Dubai', 'second hand cars Abu Dhabi', 'buy car UAE', 'used cars for sale in UAE', 'cheap cars for sale UAE', 'GCC spec cars', 'sell my car Dubai', 'car prices UAE'),
  alternates: { canonical: absoluteUrl('/motors') },
};

export default function MotorsPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Motors' }]}
        title="Cars for sale in the UAE"
        subtitle="Find your next car from private sellers and dealers. Filter by make, year, mileage and price."
        icon={Car}
        gradient="from-blue-600 to-indigo-700"
        scope={{ category: 'motors' }}
        searchLabel="Search cars, e.g. Land Cruiser"
      />
      <section className="max-w-7xl mx-auto px-4 pt-8">
        <h2 className="text-lg font-bold text-gray-900">Popular makes</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {CAR_MAKES.filter((m) => m !== 'Other').slice(0, 20).map((m) => (
            <li key={m}>
              <Link href={`/motors/${makeSlug(m)}`} className="inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow-xs ring-1 ring-gray-200 hover:ring-blue-400 hover:text-blue-700">
                {m}
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="mt-6 text-lg font-bold text-gray-900">Browse by body type</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {BODY_SLUGS.map((t) => (
            <li key={t}>
              <Link href={`/motors/body/${t}`} className="inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow-xs ring-1 ring-gray-200 hover:ring-blue-400 hover:text-blue-700">
                {BODY_SEO[t].plural}
              </Link>
            </li>
          ))}
        </ul>
        <h2 className="mt-6 text-lg font-bold text-gray-900">Used cars by emirate</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {EMIRATES.map((e) => (
            <li key={e.slug}>
              <Link href={`/emirates/${e.slug}/motors`} className="inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow-xs ring-1 ring-gray-200 hover:ring-blue-400 hover:text-blue-700">
                Used cars in {e.name}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-gray-600">
          Not sure what a car is worth? <Link href="/price-guide/motors" className="font-semibold text-blue-700 hover:underline">Check the car price guide</Link>
        </p>
      </section>
      <Suspense>
        <VerticalBrowser vertical="motors" />
      </Suspense>
      <Footer />
    </main>
  );
}
