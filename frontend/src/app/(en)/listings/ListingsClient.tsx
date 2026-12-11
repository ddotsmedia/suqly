'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { getListings } from '@/lib/api';
import { CATEGORIES, CONDITION_LABELS, EMIRATES, ListingSummary, readListingsBody } from '@/lib/site';
import { readRecentlyViewed, RecentListing } from '@/lib/recent';
import HeroBackdrop from '@/components/HeroBackdrop';

const PAGE_SIZE = 24;

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

const POSTED_WITHIN = [
  { value: '', label: 'Any time' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

type Filters = {
  q: string;
  category: string;
  emirate: string;
  condition: string;
  postedWithin: string;
  hasPhotos: boolean;
  priceMin: string;
  priceMax: string;
  sort: string;
  page: number;
};

function filtersFromUrl(params: URLSearchParams): Filters {
  const pick = (key: string, allowed: string[]) => {
    const v = params.get(key) ?? '';
    return allowed.includes(v) ? v : '';
  };
  const digits = (key: string) => (params.get(key) ?? '').replace(/[^\d]/g, '');
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    category: pick('category', CATEGORIES.map((c) => c.slug)),
    emirate: pick('emirate', EMIRATES.map((e) => e.slug)),
    condition: pick('condition', Object.keys(CONDITION_LABELS)),
    postedWithin: pick('postedWithin', ['24h', '7d', '30d']),
    hasPhotos: params.get('hasPhotos') === '1',
    priceMin: digits('priceMin'),
    priceMax: digits('priceMax'),
    sort: pick('sort', SORTS.map((s) => s.value)) || 'newest',
    page: Math.max(parseInt(params.get('page') ?? '1', 10) || 1, 1),
  };
}

function filtersToQuery(f: Filters): string {
  const params = new URLSearchParams();
  if (f.q) params.set('q', f.q);
  if (f.category) params.set('category', f.category);
  if (f.emirate) params.set('emirate', f.emirate);
  if (f.condition) params.set('condition', f.condition);
  if (f.postedWithin) params.set('postedWithin', f.postedWithin);
  if (f.hasPhotos) params.set('hasPhotos', '1');
  if (f.priceMin) params.set('priceMin', f.priceMin);
  if (f.priceMax) params.set('priceMax', f.priceMax);
  if (f.sort !== 'newest') params.set('sort', f.sort);
  if (f.page > 1) params.set('page', String(f.page));
  return params.toString();
}

function formatPrice(price: number | null, currency: string) {
  if (price === null || price === undefined) return 'Price on request';
  return `${currency} ${Number(price).toLocaleString('en-US')}`;
}

// The heading and intro sit outside Suspense so they are part of the server-rendered HTML.
export default function ListingsClient({ fallback }: { fallback?: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-indigo-950 via-blue-800 to-sky-600 text-white py-5 md:py-10 px-4">
        <HeroBackdrop />
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl md:text-4xl font-bold md:mb-2">Browse listings across the UAE</h1>
          <p className="hidden sm:block text-blue-100">Used and new items from sellers in all seven emirates. Contact sellers directly to agree a deal.</p>
          <Link href="/listings/map" className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25">
            <MapPin className="h-4 w-4" aria-hidden="true" /> View on map
          </Link>
        </div>
      </section>
      {/* Reserve a screen of space while results load so the footer does not jump (CLS). */}
      <Suspense fallback={fallback ?? <p className="max-w-7xl mx-auto min-h-screen px-4 py-12 text-gray-600">Loading listings…</p>}>
        <ListingsContent />
      </Suspense>
      <Footer />
    </main>
  );
}

function ListingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const filters = filtersFromUrl(new URLSearchParams(searchParams.toString()));
  const queryKey = filtersToQuery(filters);

  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [recent, setRecent] = useState<RecentListing[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  // Text inputs update locally and reach the URL after a short pause, so typing does not fire a request per key.
  const [qInput, setQInput] = useState(filters.q);
  const [minInput, setMinInput] = useState(filters.priceMin);
  const [maxInput, setMaxInput] = useState(filters.priceMax);

  useEffect(() => setRecent(readRecentlyViewed().slice(0, 8)), []);

  function apply(next: Partial<Filters>) {
    const merged = { ...filters, page: 1, ...next };
    const qs = filtersToQuery(merged);
    router.replace(qs ? `/listings?${qs}` : '/listings', { scroll: false });
  }

  useEffect(() => {
    const t = setTimeout(() => {
      const q = qInput.trim().slice(0, 100);
      const priceMin = minInput.replace(/[^\d]/g, '');
      const priceMax = maxInput.replace(/[^\d]/g, '');
      if (q !== filters.q || priceMin !== filters.priceMin || priceMax !== filters.priceMax) {
        apply({ q, priceMin, priceMax });
      }
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput, minInput, maxInput]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getListings(filters.page, PAGE_SIZE, {
      q: filters.q || undefined,
      category: filters.category || undefined,
      emirate: filters.emirate || undefined,
      condition: filters.condition || undefined,
      postedWithin: filters.postedWithin || undefined,
      hasPhotos: filters.hasPhotos ? '1' : undefined,
      priceMin: filters.priceMin || undefined,
      priceMax: filters.priceMax || undefined,
      sort: filters.sort,
    })
      .then((res) => {
        if (cancelled) return;
        const parsed = readListingsBody(res);
        setListings(parsed.items);
        setPages(parsed.pages);
        setTotal(parsed.total);
      })
      .catch(() => {
        if (!cancelled) setError('Listings could not be loaded. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, attempt]);

  const activeCount = [filters.category, filters.emirate, filters.condition, filters.postedWithin, filters.hasPhotos, filters.priceMin, filters.priceMax].filter(Boolean).length;

  function clearAll() {
    setQInput('');
    setMinInput('');
    setMaxInput('');
    router.replace('/listings', { scroll: false });
  }

  const selectClass = 'w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm';

  return (
    <section className="max-w-7xl mx-auto min-h-screen px-4 py-8">
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <label className="sr-only" htmlFor="listing-search">Search listings</label>
        <input
          id="listing-search"
          type="search"
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          placeholder="Search all listings, e.g. iPhone, sofa, bicycle"
          maxLength={100}
          className="flex-1 px-4 py-3 rounded-lg border border-gray-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-hidden"
        />
        <div className="flex gap-3">
          <label className="sr-only" htmlFor="listing-sort">Sort listings</label>
          <select
            id="listing-sort"
            value={filters.sort}
            onChange={(e) => apply({ sort: e.target.value })}
            className="px-3 py-3 rounded-lg border border-gray-300 bg-white"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="listing-filters"
            className="md:hidden px-4 py-3 rounded-lg border border-gray-300 bg-white font-medium"
          >
            Filters{activeCount > 0 ? ` (${activeCount})` : ''}
          </button>
        </div>
      </div>

      <div
        id="listing-filters"
        className={`${showFilters ? 'grid' : 'hidden'} md:grid grid-cols-2 md:grid-cols-6 gap-3 mb-6 p-4 rounded-xl bg-white border border-gray-200`}
      >
        <label className="text-xs font-medium text-gray-600">
          Category
          <select value={filters.category} onChange={(e) => apply({ category: e.target.value })} className={`mt-1 ${selectClass}`}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-gray-600">
          Emirate
          <select value={filters.emirate} onChange={(e) => apply({ emirate: e.target.value })} className={`mt-1 ${selectClass}`}>
            <option value="">All emirates</option>
            {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-gray-600">
          Condition
          <select value={filters.condition} onChange={(e) => apply({ condition: e.target.value })} className={`mt-1 ${selectClass}`}>
            <option value="">Any condition</option>
            {Object.entries(CONDITION_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-gray-600">
          Posted
          <select value={filters.postedWithin} onChange={(e) => apply({ postedWithin: e.target.value })} className={`mt-1 ${selectClass}`}>
            {POSTED_WITHIN.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-gray-600">
          Min price (AED)
          <input type="text" inputMode="numeric" value={minInput} onChange={(e) => setMinInput(e.target.value)} className={`mt-1 ${selectClass}`} />
        </label>
        <label className="text-xs font-medium text-gray-600">
          Max price (AED)
          <input type="text" inputMode="numeric" value={maxInput} onChange={(e) => setMaxInput(e.target.value)} className={`mt-1 ${selectClass}`} />
        </label>
        <label className="col-span-2 md:col-span-1 flex min-h-11 cursor-pointer items-center gap-2 self-end rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 has-checked:border-blue-500 has-checked:bg-blue-50">
          <input type="checkbox" checked={filters.hasPhotos} onChange={(e) => apply({ hasPhotos: e.target.checked })} className="h-4 w-4 rounded" />
          With photos only
        </label>
      </div>

      <div className="flex items-center justify-between mb-4 min-h-6" aria-live="polite">
        {!loading && !error && (
          <p className="text-sm text-gray-700">
            {total.toLocaleString('en-US')} {total === 1 ? 'listing' : 'listings'}
            {filters.q && <> for “<strong>{filters.q}</strong>”</>}
          </p>
        )}
        {(activeCount > 0 || filters.q) && (
          <button type="button" onClick={clearAll} className="text-sm text-blue-700 font-medium hover:underline">
            Clear all filters
          </button>
        )}
      </div>

      {loading && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <li key={i} className="rounded-xl border border-gray-200 bg-white overflow-hidden animate-pulse">
              <div className="aspect-4/3 bg-gray-200" />
              <div className="p-4 space-y-2">
                <div className="h-5 w-1/2 bg-gray-200 rounded" />
                <div className="h-4 w-3/4 bg-gray-100 rounded" />
              </div>
            </li>
          ))}
        </ul>
      )}

      {!loading && error && (
        <div role="alert" className="py-12 text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => setAttempt((a) => a + 1)}
            className="px-6 py-2 rounded-lg border-2 border-blue-600 text-blue-600 font-semibold hover:bg-blue-50"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && listings.length === 0 && (
        <div className="py-16 text-center">
          <p className="text-gray-800 font-medium mb-2">No listings match these filters.</p>
          <p className="text-gray-600 mb-6">Try fewer filters or a different search, or save this search to hear about new listings.</p>
          {(activeCount > 0 || filters.q) && (
            <button type="button" onClick={clearAll} className="px-5 py-2.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
              Clear all filters
            </button>
          )}
        </div>
      )}

      {!loading && !error && listings.length > 0 && <ListingCards listings={listings} />}

      {!loading && !error && pages > 1 && (
        <nav className="flex justify-center items-center gap-4 mt-10" aria-label="Pagination">
          <button
            onClick={() => apply({ page: filters.page - 1 })}
            disabled={filters.page <= 1}
            className="px-4 py-2 rounded-lg border border-gray-300 bg-white disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-gray-700">Page {filters.page} of {pages}</span>
          <button
            onClick={() => apply({ page: filters.page + 1 })}
            disabled={filters.page >= pages}
            className="px-4 py-2 rounded-lg border border-gray-300 bg-white disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      )}

      {recent.length > 0 && (
        <div className="mt-12">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Recently viewed</h2>
          <ul className="flex gap-3 overflow-x-auto pb-2">
            {recent.map((l) => (
              <li key={l.id} className="shrink-0">
                <Link href={`/listings/${l.id}`} className="block w-56 p-4 rounded-lg border border-gray-200 bg-white hover:border-blue-300">
                  <p className="text-xs text-blue-600 mb-1">{l.category}</p>
                  <p className="font-semibold text-gray-900 truncate">{l.title}</p>
                  <p className="text-sm text-gray-700">{formatPrice(l.price, l.currency || 'AED')}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
