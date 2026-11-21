import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ArHeader from '@/components/ar/ArHeader';
import ArFooter from '@/components/ar/ArFooter';
import ArListingCards from '@/components/ar/ArListingCards';
import { AR, AR_CATEGORIES, AR_EMIRATES } from '@/i18n/ar';
import { bilingualAlternates } from '@/i18n/meta';
import { CATEGORIES, fetchListingsFiltered } from '@/lib/site';

export const revalidate = 300;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = AR_CATEGORIES[slug];
  if (!cat) return { title: 'غير موجود' };
  return {
    title: { absolute: `${cat.name} في الإمارات | سوقلي` },
    description: `${cat.description} إعلانات ${cat.name} في دبي وأبوظبي والشارقة وجميع الإمارات على سوقلي.`,
    alternates: bilingualAlternates(`/categories/${slug}`, 'ar'),
  };
}

export default async function ArabicCategory({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = AR_CATEGORIES[slug];
  if (!cat) notFound();
  const listings = await fetchListingsFiltered({ category: slug }, 24);
  return (
    <>
      <ArHeader />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <nav aria-label="مسار التصفح" className="text-sm text-gray-500"><Link href="/ar" className="hover:underline">{AR.home}</Link> ‹ {cat.name}</nav>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">{cat.name} في الإمارات</h1>
        <p className="mt-1 text-gray-600">{cat.description}</p>
        <ul className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {Object.entries(AR_EMIRATES).map(([e, name]) => (
            <li key={e}><Link href={`/ar/search?category=${slug}&emirate=${e}`} className="inline-block whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-sm font-medium text-gray-800 ring-1 ring-gray-200 hover:ring-blue-400">{AR.inEmirate(name)}</Link></li>
          ))}
        </ul>
        <div className="mt-6">{listings.length ? <ArListingCards listings={listings} /> : <p className="text-gray-600">{AR.noResults}</p>}</div>
        <Link href={`/ar/search?category=${slug}`} className="mt-6 inline-block rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white">{AR.seeAll}</Link>
      </main>
      <ArFooter />
    </>
  );
}
