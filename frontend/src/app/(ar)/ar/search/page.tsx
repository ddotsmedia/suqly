import { AR } from '@/i18n/ar';
import ArListingCards from '@/components/ar/ArListingCards';
import { fetchListingsFiltered } from '@/lib/site';
import ArabicSearchClient from './SearchClient';

export const revalidate = 300;

// Server component: the newest listings are in the Arabic HTML; the interactive search replaces them on load.
export default async function ArabicSearchPage() {
  const initial = await fetchListingsFiltered({}, 24);
  const fallback = initial.length ? (
    <section className="mx-auto max-w-7xl px-4 py-8" aria-labelledby="ar-latest">
      <h2 id="ar-latest" className="mb-4 text-xl font-bold text-gray-900">{AR.latest}</h2>
      <ArListingCards listings={initial} />
    </section>
  ) : null;
  return <ArabicSearchClient fallback={fallback} />;
}
