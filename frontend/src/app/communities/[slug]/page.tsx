import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, Sparkles } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { absoluteUrl, COMMUNITIES, fetchListingsFiltered, findCommunity, findEmirate } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { communitySeo } from '@/lib/seo-keywords';
import { AREA_INFO } from '@/lib/area-guides';
import { aed, fetchPriceGuide, groupLabel } from '@/lib/price-guide';
import HeroBackdrop from '@/components/HeroBackdrop';

export function generateStaticParams() {
  return COMMUNITIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const area = findCommunity(slug);
  if (!area) return { title: 'Area not found' };
  const seo = communitySeo(area.name, findEmirate(area.emirate)?.name);
  return {
    title: `${area.name} area guide: rents, property and classifieds`,
    description: `${AREA_INFO[slug]?.summary ?? seo.description} Typical rents by bedrooms and the latest ads in ${area.name}.`,
    keywords: keywordsFor(...seo.keywords, `living in ${area.name}`, `${area.name} rent prices`),
    alternates: { canonical: absoluteUrl(`/communities/${slug}`) },
  };
}

export default async function CommunityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = findCommunity(slug);
  if (!area) notFound();
  const info = AREA_INFO[slug];
  const emirateName = findEmirate(area.emirate)?.name ?? area.emirate;
  const [listings, rents, sales] = await Promise.all([
    fetchListingsFiltered({ emirate: area.emirate, community: area.name }),
    fetchPriceGuide('property', { purpose: 'rent', emirate: area.emirate, community: area.name }),
    fetchPriceGuide('property', { purpose: 'sale', emirate: area.emirate, community: area.name }),
  ]);
  const others = COMMUNITIES.filter((c) => c.emirate === area.emirate && c.slug !== slug);
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: emirateName, path: `/emirates/${area.emirate}` }, { name: area.name, path: `/communities/${slug}` }])) }} />
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-blue-600 to-indigo-700 px-4 py-12 text-white">
        <HeroBackdrop />
        <div className="mx-auto max-w-6xl">
          <p className="mb-2 text-sm text-blue-100"><Link href={`/emirates/${area.emirate}`} className="hover:underline">{emirateName}</Link> / {area.name}</p>
          <h1 className="flex items-center gap-2 text-3xl font-bold sm:text-4xl"><MapPin className="h-8 w-8 shrink-0" aria-hidden="true" /> Living in {area.name}</h1>
          {info && <p className="mt-3 max-w-3xl text-lg text-blue-50">{info.summary}</p>}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100 lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-900">Typical yearly rent in {area.name}</h2>
          {rents?.byBedrooms?.length ? (
            <ul className="mt-3 divide-y divide-gray-100">
              {rents.byBedrooms.map((g) => (
                <li key={g.key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="shrink-0 whitespace-nowrap font-medium text-gray-800">{groupLabel('bedrooms', g)}</span>
                  <span className="text-right"><b className="text-gray-900">{aed(g.median)}</b> <span className="block text-xs text-gray-500 sm:inline">{aed(g.p25)}–{aed(g.p75)} · {g.count} ads</span></span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-gray-600">Not enough rental ads here yet to show typical rents. <Link href="/price-guide/property" className="font-semibold text-blue-600 hover:underline">See rents across {emirateName}</Link>.</p>
          )}
          {sales?.summary && (
            <p className="mt-4 text-sm text-gray-700">Typical asking price to buy: <b>{aed(sales.summary.median)}</b> <span className="text-gray-500">(from {sales.sample} ads)</span></p>
          )}
          <p className="mt-3 text-xs text-gray-500">From asking prices of Suqly ads in the last 12 months. A guide, not a valuation.</p>
        </div>
        {info && (
          <div className="space-y-4 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100">
            <div>
              <h2 className="flex items-center gap-1.5 font-bold text-gray-900"><Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" /> Good for</h2>
              <ul className="mt-2 flex flex-wrap gap-1.5">{info.goodFor.map((g) => <li key={g} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">{g}</li>)}</ul>
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Nearby</h2>
              <ul className="mt-2 space-y-1 text-sm text-gray-700">{info.nearby.map((n) => <li key={n}>· {n}</li>)}</ul>
            </div>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10">
        <h2 className="mb-4 text-xl font-bold text-gray-900">Latest ads in {area.name}</h2>
        <ListingCards listings={listings} emptyText={`No ads in ${area.name} yet. Be the first to post one.`} />
        <nav aria-label="Other areas" className="mt-10">
          <h2 className="mb-3 font-bold text-gray-900">Other {emirateName} area guides</h2>
          <ul className="flex flex-wrap gap-2">
            {others.map((c) => <li key={c.slug}><Link href={`/communities/${c.slug}`} className="inline-block rounded-full bg-white px-3 py-1.5 text-sm font-medium text-gray-700 ring-1 ring-gray-200 hover:ring-blue-400">{c.name}</Link></li>)}
          </ul>
        </nav>
      </section>
      <Footer />
    </main>
  );
}
