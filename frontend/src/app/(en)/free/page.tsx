import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Gift } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SimpleBrowse from '@/components/SimpleBrowse';
import { absoluteUrl } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Free stuff in the UAE: giveaways in Dubai, Abu Dhabi, Sharjah',
  description: 'Furniture, clothes, books, baby items and more given away for free across the UAE. Collect locally, or give away what you no longer need.',
  keywords: keywordsFor('free stuff Dubai', 'free items UAE', 'giveaway Dubai', 'free furniture Dubai', 'free stuff Abu Dhabi'),
  alternates: { canonical: absoluteUrl('/free') },
};

export default function FreePage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Free stuff', path: '/free' }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Free stuff' }]}
        title="Free stuff"
        subtitle="Things people are giving away near you. Be kind: collect on time, and only ask if you will use it."
        icon={Gift}
        gradient="from-emerald-500 to-lime-500"
        scope={{ category: 'goods' }}
        searchLabel="Search free items"
      />
      <div className="max-w-7xl mx-auto px-4 pt-6 text-sm text-gray-700">
        Giving something away? <Link href="/sell/new?category=goods" className="font-semibold text-emerald-700 hover:underline">Post it for free</Link> and enter 0 as the price.
      </div>
      <Suspense>
        <SimpleBrowse fixed={{ free: '1' }} emptyText="Nothing free right now. Check back soon, or give something away yourself." />
      </Suspense>
      <Footer />
    </main>
  );
}
