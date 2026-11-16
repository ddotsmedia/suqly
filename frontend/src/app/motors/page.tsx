import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Car } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { CAR_MAKES, makeSlug } from '@/lib/verticals';

export const metadata: Metadata = {
  title: 'Used and new cars for sale in the UAE',
  description: 'Browse cars for sale across Dubai, Abu Dhabi, Sharjah and the rest of the UAE. Filter by make, model, year, mileage and price.',
  keywords: keywordsFor('used cars UAE', 'cars for sale Dubai', 'second hand cars Abu Dhabi', 'buy car UAE'),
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
