import Link from 'next/link';
import { ListingSummary } from '@/lib/site';

// Server-rendered listing links. Shown as the Suspense fallback of /listings so the first HTML
// (for crawlers and no-JS visitors) carries real listings; the interactive list replaces it on load.
export default function ListingsStaticGrid({ items }: { items: ListingSummary[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-8" aria-labelledby="latest-listings">
      <h2 id="latest-listings" className="mb-4 text-xl font-bold text-gray-900">Latest listings</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((l) => (
          <li key={l.id} className="rounded-lg border border-gray-200 bg-white p-3">
            <Link href={`/listings/${l.id}`} className="font-semibold text-gray-900 hover:underline">{l.title}</Link>
            <p className="text-sm text-gray-700">
              {l.price === null || l.price === undefined ? 'Price on request' : `${l.currency || 'AED'} ${Number(l.price).toLocaleString('en-US')}`}
            </p>
            {l.emirate && <p className="text-xs text-gray-500">{l.community ? `${l.community}, ` : ''}{l.emirate}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
