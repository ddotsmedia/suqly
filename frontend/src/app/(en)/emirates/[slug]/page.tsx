import type { Metadata } from 'next';
import { bilingualAlternates } from '@/i18n/meta';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import { CategoryTiles } from '@/components/BrowseLinks';
import { emirateGradient } from '@/components/EmiratesGrid';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { CATEGORIES, EMIRATES, communitiesFor, fetchListingsPage, findEmirate } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { categorySeo } from '@/lib/seo-keywords';

export function generateStaticParams() {
  return EMIRATES.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const emirate = findEmirate(slug);
  if (!emirate) return { title: 'Emirate not found' };
  return {
    title: `${emirate.name} classifieds: cars, property & used items`,
    description: `Free classifieds in ${emirate.name}: used cars, apartments for rent, second-hand furniture and phones, jobs and services. Buy and sell locally on Suqly.`,
    keywords: keywordsFor(
      `${emirate.name} classifieds`,
      `free ads ${emirate.name}`,
      `buy and sell ${emirate.name}`,
      `online marketplace ${emirate.name}`,
      ...categorySeo('motors').keywords(emirate.name).slice(0, 2),
      ...categorySeo('property').keywords(emirate.name).slice(0, 2),
      ...categorySeo('goods').keywords(emirate.name).slice(0, 3),
    ),
    alternates: bilingualAlternates(`/emirates/${slug}`, 'en'),
  };
}

export default async function EmiratePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const emirate = findEmirate(slug);
  if (!emirate) notFound();

  const { items: listings, total: liveTotal } = await fetchListingsPage({ emirate: emirate.slug });
  const areas = communitiesFor(emirate.slug).slice(0, 6);

  return (
    <main className="min-h-screen bg-gray-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdHtml(
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Emirates', path: '/emirates' },
              { name: emirate.name, path: `/emirates/${emirate.slug}` },
            ]),
          ),
        }}
      />
      <Header />

      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Emirates', href: '/emirates' }, { name: emirate.name }]}
        title={`Buy and sell in ${emirate.name}`}
        subtitle={`Browse items, cars, property and services from sellers in ${emirate.name}.`}
        icon={MapPin}
        gradient={emirateGradient(emirate.slug)}
        scope={{ emirate: emirate.slug }}
        searchLabel={`Search in ${emirate.name}`}
        chips={CATEGORIES.map((c) => ({ label: c.name, href: `/emirates/${emirate.slug}/${c.slug}` }))}
      />

      <div className="pt-8">
        <CategoryTiles
          title={`Shop by category in ${emirate.name}`}
          categories={CATEGORIES}
          hrefFor={(c) => `/emirates/${emirate.slug}/${c}`}
        />
      </div>

      <section className="max-w-6xl mx-auto px-4 pt-8" aria-labelledby="emirate-intro">
        <h2 id="emirate-intro" className="text-lg font-bold text-gray-900">About {emirate.name} listings</h2>
        <p className="mt-2 text-gray-700">
          {liveTotal === 0
            ? `No listings in ${emirate.name} are live on Suqly right now.`
            : `${liveTotal} listing${liveTotal === 1 ? '' : 's'} in ${emirate.name} are live on Suqly.`}
          {areas.length > 0 && ` Areas on the list include ${areas.join(', ')}.`}
        </p>
      </section>
      <section className="max-w-6xl mx-auto px-4 pb-12">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-gray-900">Latest in {emirate.name}</h2>
          <Link href={`/listings?emirate=${emirate.slug}`} className="shrink-0 text-sm font-semibold text-blue-700 hover:text-blue-800">
            Filter and sort →
          </Link>
        </div>
        <ListingCards listings={listings} emptyText={`No listings in ${emirate.name} yet. Be the first to post one.`} />
      </section>

      <Footer />
    </main>
  );
}
