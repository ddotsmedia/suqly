import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TrendingDown } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SimpleBrowse from '@/components/SimpleBrowse';
import { absoluteUrl } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Price drops: deals in the UAE',
  description: 'Cars, property and items whose sellers cut the price in the last 30 days. See the old price, the new price and how much you save.',
  keywords: keywordsFor('price drop UAE', 'deals Dubai', 'reduced price cars Dubai', 'discount used items UAE'),
  alternates: { canonical: absoluteUrl('/deals') },
};

export default function DealsPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Price drops', path: '/deals' }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Price drops' }]}
        title="Price drops"
        subtitle="Ads whose sellers lowered the price in the last 30 days, with the old price shown."
        icon={TrendingDown}
        gradient="from-rose-500 to-orange-500"
        scope={{}}
        searchLabel="Search all ads"
      />
      <Suspense>
        <SimpleBrowse fixed={{ priceDropped: '1' }} categories={['goods', 'motors', 'property', 'businesses']} emptyText="No price drops right now. Save a search to hear when prices fall." />
      </Suspense>
      <Footer />
    </main>
  );
}
