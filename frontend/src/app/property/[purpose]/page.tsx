import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { House, KeyRound } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';

const PAGES = {
  rent: {
    title: 'Property for rent in the UAE',
    heading: 'Property for rent',
    subtitle: 'Apartments, villas and townhouses to rent. Prices shown are yearly rent.',
    keywords: ['apartments for rent Dubai', 'villa for rent Abu Dhabi', 'flat for rent Sharjah', 'studio for rent UAE'],
    icon: KeyRound,
    gradient: 'from-emerald-500 to-teal-600',
  },
  sale: {
    title: 'Property for sale in the UAE',
    heading: 'Property for sale',
    subtitle: 'Homes, land and commercial property to buy across all seven emirates.',
    keywords: ['apartments for sale Dubai', 'villa for sale Abu Dhabi', 'buy property UAE', 'townhouse for sale Dubai'],
    icon: House,
    gradient: 'from-indigo-500 to-purple-600',
  },
} as const;

type Purpose = keyof typeof PAGES;
const isPurpose = (p: string): p is Purpose => p in PAGES;

export function generateStaticParams() {
  return Object.keys(PAGES).map((purpose) => ({ purpose }));
}

export async function generateMetadata({ params }: { params: Promise<{ purpose: string }> }): Promise<Metadata> {
  const { purpose } = await params;
  if (!isPurpose(purpose)) return { title: 'Not found' };
  const p = PAGES[purpose];
  return {
    title: p.title,
    description: `${p.subtitle} Filter by bedrooms, property type, furnishing and price on Suqly.`,
    keywords: keywordsFor(...p.keywords),
    alternates: { canonical: absoluteUrl(`/property/${purpose}`) },
  };
}

export default async function PropertyPurposePage({ params }: { params: Promise<{ purpose: string }> }) {
  const { purpose } = await params;
  if (!isPurpose(purpose)) notFound();
  const p = PAGES[purpose];
  return (
    <main className="min-h-screen bg-gray-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Property', path: '/property' }, { name: p.heading, path: `/property/${purpose}` }])) }}
      />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Property', href: '/property' }, { name: p.heading }]}
        title={p.title}
        subtitle={p.subtitle}
        icon={p.icon}
        gradient={p.gradient}
        scope={{ category: 'property' }}
        searchLabel="Search by area or building"
      />
      <Suspense>
        <VerticalBrowser vertical="property" fixed={{ purpose }} />
      </Suspense>
      <Footer />
    </main>
  );
}
