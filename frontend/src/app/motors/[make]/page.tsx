import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Car } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import Link from 'next/link';
import { absoluteUrl, EMIRATES } from '@/lib/site';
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
      <nav aria-label={`${make} by emirate`} className="max-w-7xl mx-auto px-4 pt-6">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {EMIRATES.map((e) => (
            <li key={e.slug}>
              <Link href={`/motors/${makeSlug(make)}/${e.slug}`} className="inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-blue-400">
                {make} in {e.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Suspense>
        <VerticalBrowser vertical="motors" fixed={{ make }} />
      </Suspense>
      <Footer />
    </main>
  );
}
