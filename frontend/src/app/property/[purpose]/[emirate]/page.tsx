import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { House, KeyRound } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, EMIRATES, findEmirate } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { PROPERTY_AREA_PARAMS, PROPERTY_TYPE_SEO, propertyAreaSeo } from '@/lib/seo-keywords';

type Params = Promise<{ purpose: string; emirate: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return PROPERTY_AREA_PARAMS;
}

function read(purpose: string, emirate: string) {
  if (purpose !== 'rent' && purpose !== 'sale') return null;
  const seo = propertyAreaSeo(purpose, emirate);
  const e = findEmirate(emirate);
  return seo && e ? { purpose, seo, e } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { purpose, emirate } = await params;
  const r = read(purpose, emirate);
  if (!r) return { title: 'Not found' };
  return {
    title: r.seo.title,
    description: r.seo.description,
    keywords: keywordsFor(...r.seo.keywords),
    alternates: { canonical: absoluteUrl(`/property/${purpose}/${emirate}`) },
  };
}

export default async function PropertyAreaPage({ params }: { params: Params }) {
  const { purpose, emirate } = await params;
  const r = read(purpose, emirate);
  if (!r) notFound();
  const label = purpose === 'rent' ? 'For rent' : 'For sale';
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Property', path: '/property' },
    { name: label, path: `/property/${purpose}` },
    { name: r.e.name, path: `/property/${purpose}/${emirate}` },
  ];
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd(crumbs)) }} />
      <Header />
      <BrowseHero
        crumbs={crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: c.name } : { name: c.name, href: c.path }))}
        title={r.seo.title}
        subtitle={r.seo.description}
        icon={purpose === 'rent' ? KeyRound : House}
        gradient={purpose === 'rent' ? 'from-emerald-500 to-teal-600' : 'from-indigo-500 to-purple-600'}
        scope={{ category: 'property', emirate }}
        searchLabel={`Search ${r.e.name} by area or building`}
      />
      <nav aria-label="Other emirates" className="max-w-7xl mx-auto px-4 pt-6 space-y-2">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {Object.entries(PROPERTY_TYPE_SEO)
            .filter(([, v]) => v.purposes.includes(purpose as 'rent' | 'sale'))
            .map(([t, v]) => (
              <li key={t}>
                <Link href={`/property/${purpose}/${emirate}/${t}`} className="inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-emerald-400">
                  {v.plural} {purpose === 'rent' ? 'for rent' : 'for sale'}
                </Link>
              </li>
            ))}
        </ul>
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {EMIRATES.filter((x) => x.slug !== emirate).map((x) => (
            <li key={x.slug}>
              <Link href={`/property/${purpose}/${x.slug}`} className="inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-emerald-400">
                {purpose === 'rent' ? 'Rent' : 'Buy'} in {x.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href={`/price-guide/property?purpose=${purpose}&emirate=${emirate}`} className="inline-block whitespace-nowrap rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:ring-emerald-400">
              Typical {purpose === 'rent' ? 'rents' : 'prices'} in {r.e.name}
            </Link>
          </li>
        </ul>
      </nav>
      <Suspense>
        <VerticalBrowser vertical="property" fixed={{ purpose, emirate }} />
      </Suspense>
      <Footer />
    </main>
  );
}
