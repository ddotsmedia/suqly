'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import ListingCards from '@/components/ListingCards';
import { apiCall } from '@/lib/api';
import { CATEGORIES, EMIRATES, ListingSummary, readListingsBody } from '@/lib/site';

const PAGE_SIZE = 24;
const selectClass = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900';

// A listing grid with fixed API filters (e.g. free=1) plus emirate and, optionally, category.
export default function SimpleBrowse({ fixed, categories, emptyText }: { fixed: Record<string, string>; categories?: string[]; emptyText: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const emirate = params.get('emirate') ?? '';
  const category = params.get('category') ?? '';
  const [items, setItems] = useState<ListingSummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const fixedKey = JSON.stringify(fixed);
  const query = useMemo(() => {
    const q = new URLSearchParams({ ...(JSON.parse(fixedKey) as Record<string, string>), limit: String(PAGE_SIZE) });
    if (emirate) q.set('emirate', emirate);
    if (category && categories?.includes(category)) q.set('category', category);
    return q.toString();
  }, [fixedKey, emirate, category, categories]);

  useEffect(() => {
    let cancelled = false;
    setItems(null); // eslint-disable-line react-hooks/set-state-in-effect -- reset while the new filter loads
    setPage(1);
    setError('');
    apiCall(`/listings?${query}&page=1`)
      .then((res) => {
        if (cancelled) return;
        const body = readListingsBody(res);
        setItems(body.items);
        setTotal(body.total);
      })
      .catch(() => !cancelled && (setItems([]), setError('Could not load listings. Please try again.')));
    return () => {
      cancelled = true;
    };
  }, [query]);

  function set(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  async function more() {
    setBusy(true);
    try {
      const res = await apiCall(`/listings?${query}&page=${page + 1}`);
      setItems((prev) => [...(prev ?? []), ...readListingsBody(res).items]);
      setPage((p) => p + 1);
    } catch {
      setError('Could not load more listings.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <label>
          <span className="sr-only">Emirate</span>
          <select value={emirate} onChange={(e) => set('emirate', e.target.value)} className={selectClass}>
            <option value="">All emirates</option>
            {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </select>
        </label>
        {categories && (
          <label>
            <span className="sr-only">Category</span>
            <select value={category} onChange={(e) => set('category', e.target.value)} className={selectClass}>
              <option value="">All categories</option>
              {CATEGORIES.filter((c) => categories.includes(c.slug)).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </label>
        )}
        <p className="ml-auto text-sm text-gray-600" aria-live="polite">{items === null ? 'Loading…' : `${total.toLocaleString('en-US')} ${total === 1 ? 'ad' : 'ads'}`}</p>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {items === null ? (
        <div className="flex justify-center py-20 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
      ) : (
        <>
          <ListingCards listings={items} emptyText={emptyText} />
          {items.length < total && (
            <div className="mt-8 flex justify-center">
              <button type="button" onClick={more} disabled={busy} className="rounded-xl bg-gray-900 px-6 py-3 font-semibold text-white hover:bg-gray-800 disabled:opacity-50">{busy ? 'Loading…' : 'Show more'}</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
