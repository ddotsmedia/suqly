import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Car } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import Link from 'next/link';
import { absoluteUrl, fetchListingsPage } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { CAR_MAKES, makeFromSlug, makeSlug } from '@/lib/verticals';

export function generateStaticParams() {
  return CAR_MAKES.filter((m) => m !== 'Other').map((m) => ({ make: makeSlug(m) }));
}

export async function generateMetadata({ params }: { params: Promise<{ make: string }> }): Promise<Metadata> {
  const make = makeFromSlug((await params).make);
  if (!make) return { title: 'Make not found' };
  return {
    title: `${make} for sale in the UAE — used and new`,
    description: `Browse ${make} cars for sale in Dubai, Abu Dhabi, Sharjah and across the UAE. Filter by model, year, mileage and price.`,
    keywords: keywordsFor(`${make} for sale UAE`, `used ${make} Dubai`, `${make} price UAE`, `used ${make} for sale Abu Dhabi`, `second hand ${make} UAE`, `${make} for sale Sharjah`, `cheap ${make} UAE`, `${make} GCC spec`),
    alternates: { canonical: absoluteUrl(`/motors/${makeSlug(make)}`) },
  };
}

export default async function MakePage({ params }: { params: Promise<{ make: string }> }) {
  const make = makeFromSlug((await params).make);
  if (!make) notFound();
  const crumbs = [{ name: 'Home', href: '/' }, { name: 'Motors', href: '/motors' }, { name: make }];
  // Real live data per make: the count and newest ads make each make page different from the others.
  const { items, total } = await fetchListingsPage({ category: 'motors', make }, 3);
  return (
    <main className="min-h-screen bg-gray-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Motors', path: '/motors' }, { name: make, path: `/motors/${makeSlug(make)}` }])) }}
      />
      <Header />
      <BrowseHero
        crumbs={crumbs}
        title={`${make} for sale in the UAE`}
        subtitle={`Every ${make} listed on Suqly. Narrow down by model, year, mileage and emirate.`}
        icon={Car}
        gradient="from-blue-600 to-indigo-700"
        scope={{ category: 'motors' }}
        searchLabel={`Search ${make} models`}
      />
      <section className="mx-auto max-w-7xl px-4 pt-6" aria-labelledby="make-intro">
        <h2 id="make-intro" className="text-lg font-bold text-gray-900">{make} listings on Suqly</h2>
        <p className="mt-1 text-gray-700">
          {total === 0
            ? `No ${make} listings are live on Suqly right now. New ${make} ads appear here as sellers post them.`
            : `${total} ${make} listing${total === 1 ? '' : 's'} live on Suqly now.`}
        </p>
        {items.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {items.map((l) => (
              <li key={l.id}><Link href={`/listings/${l.id}`} className="inline-block rounded-full bg-white px-3 py-1 text-sm text-blue-700 ring-1 ring-gray-200 hover:ring-blue-400">{l.title}</Link></li>
            ))}
          </ul>
        )}
      </section>
      <Suspense>
        <VerticalBrowser vertical="motors" fixed={{ make }} />
      </Suspense>
      <Footer />
    </main>
  );
}
