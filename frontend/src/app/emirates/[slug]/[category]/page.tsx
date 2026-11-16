import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BrowseHero from '@/components/BrowseHero';
import { CategoryTiles, EmirateTiles } from '@/components/BrowseLinks';
import { CATEGORY_FALLBACK, CATEGORY_STYLE } from '@/components/CategoriesGrid';
import { emirateGradient } from '@/components/EmiratesGrid';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { categorySeo } from '@/lib/seo-keywords';
import { keywordsFor } from '@/lib/seo';
import {
  absoluteUrl,
  CATEGORIES,
  EMIRATES,
  fetchListingsFiltered,
  findCategory,
  findEmirate,
} from '@/lib/site';

type Params = Promise<{ slug: string; category: string }>;

// 8 emirates x 6 categories = 48 pages, built at deploy time.
export function generateStaticParams() {
  return EMIRATES.flatMap((e) => CATEGORIES.map((c) => ({ slug: e.slug, category: c.slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, category } = await params;
  const emirate = findEmirate(slug);
  const cat = findCategory(category);
  if (!emirate || !cat) return { title: 'Page not found' };
  return {
    title: categorySeo(cat.slug).headline(emirate.name),
    description: categorySeo(cat.slug).description(emirate.name),
    keywords: keywordsFor(...categorySeo(cat.slug).keywords(emirate.name)),
    alternates: { canonical: absoluteUrl(`/emirates/${slug}/${category}`) },
  };
}

export default async function EmirateCategoryPage({ params }: { params: Params }) {
  const { slug, category } = await params;
  const emirate = findEmirate(slug);
  const cat = findCategory(category);
  if (!emirate || !cat) notFound();

  const listings = await fetchListingsFiltered({ emirate: emirate.slug, category: cat.slug });

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />

      <BrowseHero
        crumbs={[
          { name: 'Home', href: '/' },
          { name: emirate.name, href: `/emirates/${emirate.slug}` },
          { name: cat.name },
        ]}
        title={categorySeo(cat.slug).headline(emirate.name)}
        subtitle={categorySeo(cat.slug).description(emirate.name)}
        icon={(CATEGORY_STYLE[cat.slug] ?? CATEGORY_FALLBACK).icon}
        gradient={emirateGradient(emirate.slug)}
        scope={{ category: cat.slug, emirate: emirate.slug }}
        searchLabel={`Search ${cat.name.toLowerCase()} in ${emirate.name}`}
      />

      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-gray-900">Latest {cat.name.toLowerCase()} in {emirate.name}</h2>
          <Link href={`/listings?category=${cat.slug}&emirate=${emirate.slug}`} className="shrink-0 text-sm font-semibold text-blue-700 hover:text-blue-800">
            Filter and sort →
          </Link>
        </div>
        <ListingCards
          listings={listings}
          emptyText={`No ${cat.name.toLowerCase()} listings in ${emirate.name} yet. Be the first to post one.`}
        />
      </section>

      <CategoryTiles
        title={`Other categories in ${emirate.name}`}
        categories={CATEGORIES.filter((c) => c.slug !== cat.slug)}
        hrefFor={(c) => `/emirates/${emirate.slug}/${c}`}
      />
      <EmirateTiles
        title={`${cat.name} in other emirates`}
        emirates={EMIRATES.filter((e) => e.slug !== emirate.slug)}
        hrefFor={(e) => `/emirates/${e}/${cat.slug}`}
      />

      <Footer />
    </main>
  );
}
