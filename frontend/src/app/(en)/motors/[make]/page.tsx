import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Car } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl } from '@/lib/site';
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
      <Suspense>
        <VerticalBrowser vertical="motors" fixed={{ make }} />
      </Suspense>
      <Footer />
    </main>
  );
}
