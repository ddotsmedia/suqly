import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Car } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, EMIRATES, findEmirate, fetchLandingCounts, landingIndexable } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { makeAreaSeo } from '@/lib/seo-keywords';
import { CAR_MAKES, makeFromSlug, makeSlug } from '@/lib/verticals';

type Params = Promise<{ make: string; emirate: string }>;

export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return CAR_MAKES.filter((m) => m !== 'Other').flatMap((m) => EMIRATES.map((e) => ({ make: makeSlug(m), emirate: e.slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await params;
  const make = makeFromSlug(p.make);
  const seo = make ? makeAreaSeo(make, p.emirate) : null;
  if (!make || !seo) return { title: 'Not found' };
  const indexable = landingIndexable(await fetchLandingCounts(), 'motors', make, p.emirate);
  return {
    title: seo.title,
    description: seo.description,
    keywords: keywordsFor(...seo.keywords),
    alternates: { canonical: absoluteUrl(`/motors/${p.make}/${p.emirate}`) },
    robots: { index: indexable, follow: true },
  };
}

export default async function MakeAreaPage({ params }: { params: Params }) {
  const p = await params;
  const make = makeFromSlug(p.make);
  const e = findEmirate(p.emirate);
  const seo = make ? makeAreaSeo(make, p.emirate) : null;
  if (!make || !e || !seo) notFound();
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Motors', path: '/motors' },
    { name: make, path: `/motors/${p.make}` },
    { name: e.name, path: `/motors/${p.make}/${p.emirate}` },
  ];
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd(crumbs)) }} />
      <Header />
      <BrowseHero
        crumbs={crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: c.name } : { name: c.name, href: c.path }))}
        title={seo.title}
        subtitle={seo.description}
        icon={Car}
        gradient="from-blue-600 to-indigo-700"
        scope={{ category: 'motors', emirate: p.emirate }}
        searchLabel={`Search ${make} models in ${e.name}`}
      />
      <nav aria-label={`${make} in other emirates`} className="max-w-7xl mx-auto px-4 pt-6">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {EMIRATES.filter((x) => x.slug !== p.emirate).map((x) => (
            <li key={x.slug}>
              <Link href={`/motors/${p.make}/${x.slug}`} className="inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-blue-400">
                {make} in {x.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href={`/price-guide/motors?make=${encodeURIComponent(make)}&emirate=${p.emirate}`} className="inline-block whitespace-nowrap rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 ring-1 ring-blue-200">
              {make} prices in {e.name}
            </Link>
          </li>
        </ul>
      </nav>
      <Suspense>
        <VerticalBrowser vertical="motors" fixed={{ make, emirate: p.emirate }} />
      </Suspense>
      <Footer />
    </main>
  );
}
