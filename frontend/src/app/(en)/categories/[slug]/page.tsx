import type { Metadata } from 'next';
import { bilingualAlternates } from '@/i18n/meta';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BrowseHero from '@/components/BrowseHero';
import { EmirateTiles } from '@/components/BrowseLinks';
import { CATEGORY_FALLBACK, CATEGORY_STYLE } from '@/components/CategoriesGrid';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { CATEGORIES, EMIRATES, fetchListingsPage, findCategory } from '@/lib/site';
import { findSubcategory, subcategoriesFor } from '@/lib/subcategories';
import { subTypes } from '@/lib/goods-taxonomy';
import { CAR_MAKES } from '@/lib/verticals';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { categorySeo } from '@/lib/seo-keywords';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = findCategory(slug);
  if (!category) return { title: 'Category not found' };
  return {
    title: categorySeo(category.slug).headline('the UAE'),
    description: categorySeo(category.slug).description('Dubai, Abu Dhabi, Sharjah and across the UAE'),
    keywords: keywordsFor(...categorySeo(category.slug).keywords('UAE'), ...categorySeo(category.slug).keywords('Dubai')),
    alternates: bilingualAlternates(`/categories/${slug}`, 'en'),
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sub?: string; type?: string; make?: string; purpose?: string }>;
}) {
  const { slug } = await params;
  const { sub, type, make, purpose } = await searchParams;
  const category = findCategory(slug);
  if (!category) notFound();

  // Ignore unknown ?sub= values so a bad link shows the full category instead of nothing.
  const subcategory = findSubcategory(category.slug, sub);
  // A third level of chips: goods and motors item types (?type=), car makes for car sub-categories
  // (?make=), and rent/sale for property (?purpose=). Unknown values are ignored.
  const isCarSub = category.slug === 'motors' && !!subcategory && subTypes('motors', subcategory.slug).length === 0;
  const level: { param: string; label: string; options: { slug: string; name: string }[] } | null =
    category.slug === 'property'
      ? { param: 'purpose', label: 'Rent or buy', options: [{ slug: 'rent', name: 'For rent' }, { slug: 'sale', name: 'For sale' }] }
      : isCarSub
        ? { param: 'make', label: 'by make', options: CAR_MAKES.filter((m) => m !== 'Other').map((m) => ({ slug: m, name: m })) }
        : subTypes(category.slug, subcategory?.slug).length
          ? { param: 'type', label: 'by type', options: subTypes(category.slug, subcategory?.slug) }
          : null;
  const picked = level?.options.find((o) => o.slug === ({ type, make, purpose } as Record<string, string | undefined>)[level.param]);
  const itemType = level?.param === 'type' ? picked : undefined;
  const { items: listings, total: liveTotal } = await fetchListingsPage({
    category: category.slug,
    subcategory: subcategory?.slug,
    itemType: itemType?.slug,
    make: level?.param === 'make' ? picked?.slug : undefined,
    purpose: level?.param === 'purpose' ? picked?.slug : undefined,
  });
  const base = `/categories/${category.slug}${subcategory ? `?sub=${subcategory.slug}` : ''}`;
  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${active ? 'bg-gray-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`;
  const subChips = subcategoriesFor(category.slug);

  return (
    <main className="min-h-screen bg-gray-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdHtml(
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Categories', path: '/categories' },
              { name: category.name, path: `/categories/${category.slug}` },
            ]),
          ),
        }}
      />
      <Header />

      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Categories', href: '/categories' }, { name: category.name }]}
        title={categorySeo(category.slug).headline('the UAE')}
        subtitle={categorySeo(category.slug).description('Dubai, Abu Dhabi, Sharjah and across the UAE')}
        icon={(CATEGORY_STYLE[category.slug] ?? CATEGORY_FALLBACK).icon}
        gradient={(CATEGORY_STYLE[category.slug] ?? CATEGORY_FALLBACK).tile}
        scope={{ category: category.slug }}
        searchLabel={`Search ${category.name.toLowerCase()}`}
        chips={subcategoriesFor(category.slug).slice(0, 7).map((sc) => ({ label: sc.name, href: `/categories/${category.slug}?sub=${sc.slug}` }))}
      />

      <section className="max-w-6xl mx-auto px-4 pt-8">
        <div className="flex gap-2 overflow-x-auto pb-2" role="list" aria-label={`${category.name} types`}>
          <Link
            role="listitem"
            href={`/categories/${category.slug}`}
            aria-current={!subcategory ? 'page' : undefined}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${!subcategory ? 'bg-gray-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            All {category.name.toLowerCase()}
          </Link>
          {subChips.map((s) => (
            <Link
              role="listitem"
              key={s.slug}
              href={`/categories/${category.slug}?sub=${s.slug}`}
              aria-current={subcategory?.slug === s.slug ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${subcategory?.slug === s.slug ? 'bg-gray-900 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              {s.name}
            </Link>
          ))}
        </div>
        {level && (category.slug === 'property' || subcategory) && (
          <div className="mt-3 flex flex-wrap gap-2" role="list" aria-label={`${subcategory?.name ?? category.name} ${level.label}`}>
            <Link role="listitem" href={base} aria-current={!picked ? 'page' : undefined} className={chip(!picked).replace('px-4 py-2', 'px-3 py-1.5')}>
              All {(subcategory?.name ?? category.name).toLowerCase()}
            </Link>
            {level.options.map((o) => (
              <Link
                role="listitem"
                key={o.slug}
                href={`${base}${base.includes('?') ? '&' : '?'}${level.param}=${encodeURIComponent(o.slug)}`}
                aria-current={picked?.slug === o.slug ? 'page' : undefined}
                className={chip(picked?.slug === o.slug).replace('px-4 py-2', 'px-3 py-1.5')}
              >
                {o.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="max-w-6xl mx-auto px-4 pt-8" aria-labelledby="cat-intro">
        <h2 id="cat-intro" className="text-lg font-bold text-gray-900">About {category.name} on Suqly</h2>
        <p className="mt-2 text-gray-700">
          {liveTotal === 0
            ? `No ${category.name.toLowerCase()} listings match this view right now.`
            : `${liveTotal} ${category.name.toLowerCase()} listing${liveTotal === 1 ? '' : 's'} match this view on Suqly.`}
          {subChips.length > 0 && ` Popular types include ${subChips.slice(0, 5).map((sc) => sc.name.toLowerCase()).join(', ')}.`}
        </p>
      </section>
      <section className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-gray-900">
            {picked ? `${picked.name} · ${subcategory?.name ?? category.name}` : subcategory ? subcategory.name : `Latest ${category.name.toLowerCase()}`}
          </h2>
          <Link href={`/listings?category=${category.slug}`} className="shrink-0 text-sm font-semibold text-blue-700 hover:text-blue-800">
            Filter and sort →
          </Link>
        </div>
        <ListingCards
          listings={listings}
          emptyText={`No ${picked ? picked.name.toLowerCase() : subcategory ? subcategory.name.toLowerCase() : category.name.toLowerCase()} listings yet. Be the first to post one.`}
        />
      </section>

      <EmirateTiles
        title={`${category.name} by emirate`}
        emirates={EMIRATES}
        hrefFor={(e) => `/emirates/${e}/${category.slug}`}
      />

      <Footer />
    </main>
  );
}
