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
  return Object.keys(AR_EMIRATES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const name = AR_EMIRATES[slug];
  if (!name) return { title: 'غير موجود' };
  return {
    title: { absolute: `إعلانات مبوبة في ${name}: سيارات وعقارات ووظائف | سوقلي` },
    description: `بيع واشترِ مجاناً في ${name}: سيارات مستعملة، شقق للإيجار، وظائف، خدمات وأثاث وهواتف من بائعين محليين.`,
    alternates: bilingualAlternates(`/emirates/${slug}`, 'ar'),
  };
}

export default async function ArabicEmirate({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const name = AR_EMIRATES[slug];
  if (!name) notFound();
  const listings = await fetchListingsFiltered({ emirate: slug }, 24);
  return (
    <>
      <ArHeader />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <nav aria-label="مسار التصفح" className="text-sm text-gray-500"><Link href="/ar" className="hover:underline">{AR.home}</Link> ‹ {name}</nav>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">إعلانات في {name}</h1>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CATEGORIES.map((c) => (
            <li key={c.slug}><Link href={`/ar/search?category=${c.slug}&emirate=${slug}`} className="block rounded-xl bg-white px-3 py-3 text-sm font-semibold text-gray-800 ring-1 ring-gray-200 hover:ring-blue-400">{AR_CATEGORIES[c.slug].name}</Link></li>
          ))}
        </ul>
        <h2 className="mt-8 mb-4 text-xl font-bold text-gray-900">{AR.latest}</h2>
        {listings.length ? <ArListingCards listings={listings} /> : <p className="text-gray-600">{AR.noResults}</p>}
        <Link href={`/ar/search?emirate=${slug}`} className="mt-6 inline-block rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white">{AR.seeAll}</Link>
      </main>
      <ArFooter />
    </>
  );
}
