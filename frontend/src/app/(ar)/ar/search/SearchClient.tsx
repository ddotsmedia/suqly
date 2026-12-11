'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import ArHeader from '@/components/ar/ArHeader';
import ArFooter from '@/components/ar/ArFooter';
import ArListingCards from '@/components/ar/ArListingCards';
import { apiCall } from '@/lib/api';
import { AR, AR_CATEGORIES, AR_EMIRATES } from '@/i18n/ar';
import { CATEGORIES, ListingSummary, readListingsBody } from '@/lib/site';

const PAGE = 24;
const field = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm';

function ArabicSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const emirate = params.get('emirate') ?? '';
  const [text, setText] = useState(q);
  const [items, setItems] = useState<ListingSummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);

  const query = (p: number) => {
    const s = new URLSearchParams({ page: String(p), limit: String(PAGE) });
    if (q) s.set('q', q);
    if (category) s.set('category', category);
    if (emirate) s.set('emirate', emirate);
    return `/listings?${s}`;
  };

  useEffect(() => {
    let cancelled = false;
    setItems(null); // eslint-disable-line react-hooks/set-state-in-effect -- reset while loading
    setPage(1);
    apiCall(query(1))
      .then((r) => { if (cancelled) return; const b = readListingsBody(r); setItems(b.items); setTotal(b.total); setPages(b.pages); })
      .catch(() => !cancelled && setItems([]));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- query() only reads these
  }, [q, category, emirate]);

  async function loadMore() {
    setMore(true);
    try {
      const b = readListingsBody(await apiCall(query(page + 1)));
      setItems((x) => [...(x ?? []), ...b.items]);
      setPage(page + 1);
    } finally {
      setMore(false);
    }
  }

  function update(next: Record<string, string>) {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    router.replace(`${pathname}${p.size ? `?${p}` : ''}`, { scroll: false });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    update({ q: text.trim() });
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900">{q ? `نتائج البحث عن «${q}»` : AR.search}</h1>
      <form onSubmit={submit} role="search" className="mt-4 flex gap-2">
        <label htmlFor="ar-q" className="sr-only">{AR.search}</label>
        <input id="ar-q" value={text} onChange={(e) => setText(e.target.value)} placeholder={AR.searchPlaceholder} className={`${field} min-w-0 flex-1 py-3`} />
        <button className="rounded-lg bg-blue-600 px-5 font-semibold text-white">{AR.search}</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        <select aria-label={AR.categories} value={category} onChange={(e) => update({ category: e.target.value })} className={field}>
          <option value="">{AR.allCategories}</option>
          {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{AR_CATEGORIES[c.slug].name}</option>)}
        </select>
        <select aria-label={AR.emirates} value={emirate} onChange={(e) => update({ emirate: e.target.value })} className={field}>
          <option value="">{AR.allEmirates}</option>
          {Object.entries(AR_EMIRATES).map(([s, n]) => <option key={s} value={s}>{n}</option>)}
        </select>
      </div>
      <p className="mt-4 text-sm text-gray-600" aria-live="polite">{items === null ? AR.loading : AR.results(total)}</p>
      <div className="mt-3">
        {items && items.length > 0 && <ArListingCards listings={items} />}
        {items?.length === 0 && <p className="text-gray-600">{AR.noResults}</p>}
      </div>
      {items && page < pages && (
        <button type="button" onClick={loadMore} disabled={more} className="mt-6 rounded-xl bg-white px-5 py-3 font-semibold text-gray-800 ring-1 ring-gray-300 disabled:opacity-50">
          {more ? AR.loading : AR.loadMore}
        </button>
      )}
      <p className="mt-6 text-xs text-gray-500">{AR.englishNote}</p>
    </main>
  );
}

export default function ArabicSearchClient({ fallback }: { fallback?: React.ReactNode }) {
  return (
    <>
      <ArHeader />
      <Suspense fallback={fallback}>
        <ArabicSearch />
      </Suspense>
      <ArFooter />
    </>
  );
}
