import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { House, KeyRound } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, EMIRATES, findEmirate, fetchLandingCounts, landingIndexable } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { PROPERTY_TYPE_AREA_PARAMS, PROPERTY_TYPE_SEO, propertyTypeAreaSeo } from '@/lib/seo-keywords';

type Params = Promise<{ purpose: string; emirate: string; type: string }>;

export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return PROPERTY_TYPE_AREA_PARAMS;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { purpose, emirate, type } = await params;
  const seo = propertyTypeAreaSeo(purpose, emirate, type);
  if (!seo) return { title: 'Not found' };
  const indexable = landingIndexable(await fetchLandingCounts(), 'property', purpose, emirate, type);
  return {
    title: seo.title,
    description: seo.description,
    keywords: keywordsFor(...seo.keywords),
    alternates: { canonical: absoluteUrl(`/property/${purpose}/${emirate}/${type}`) },
    // Stay out of search results until there are ads to show.
    robots: { index: indexable, follow: true },
  };
}

export default async function PropertyTypeAreaPage({ params }: { params: Params }) {
  const { purpose, emirate, type } = await params;
  const seo = propertyTypeAreaSeo(purpose, emirate, type);
  const e = findEmirate(emirate);
  if (!seo || !e) notFound();
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Property', path: '/property' },
    { name: purpose === 'rent' ? 'For rent' : 'For sale', path: `/property/${purpose}` },
    { name: e.name, path: `/property/${purpose}/${emirate}` },
    { name: PROPERTY_TYPE_SEO[type].plural, path: `/property/${purpose}/${emirate}/${type}` },
  ];
  const chip = 'inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-emerald-400';
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd(crumbs)) }} />
      <Header />
      <BrowseHero
        crumbs={crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: c.name } : { name: c.name, href: c.path }))}
        title={seo.title}
        subtitle={seo.description}
        icon={purpose === 'rent' ? KeyRound : House}
        gradient={purpose === 'rent' ? 'from-emerald-500 to-teal-600' : 'from-indigo-500 to-purple-600'}
        scope={{ category: 'property', emirate }}
        searchLabel={`Search ${e.name} by area or building`}
      />
      <nav aria-label="Related searches" className="max-w-7xl mx-auto px-4 pt-6 space-y-2">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {Object.entries(PROPERTY_TYPE_SEO)
            .filter(([t, v]) => t !== type && v.purposes.includes(purpose as 'rent' | 'sale'))
            .map(([t, v]) => (
              <li key={t}><Link href={`/property/${purpose}/${emirate}/${t}`} className={chip}>{v.plural} in {e.name}</Link></li>
            ))}
        </ul>
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {EMIRATES.filter((x) => x.slug !== emirate).map((x) => (
            <li key={x.slug}><Link href={`/property/${purpose}/${x.slug}/${type}`} className={chip}>{PROPERTY_TYPE_SEO[type].plural} in {x.name}</Link></li>
          ))}
        </ul>
      </nav>
      <Suspense>
        <VerticalBrowser vertical="property" fixed={{ purpose, emirate, propertyType: type }} />
      </Suspense>
      <Footer />
    </main>
  );
}
