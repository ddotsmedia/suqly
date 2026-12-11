'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { BadgeCheck, Search } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { CATEGORIES, EMIRATES, findEmirate, timeAgo } from '@/lib/site';
import { aed, attributeSummary, Attributes } from '@/lib/verticals';
import HeroBackdrop from '@/components/HeroBackdrop';

type Item = { id: number; title: string; price: number; category: string; emirate: string | null; soldAt: string; thumbnail: string | null; attributes: Attributes };
type Result = { count: number; median: number | null; low: number | null; high: number | null; items: Item[] };
const CATS = CATEGORIES.filter((c) => c.slug !== 'jobs');
const field = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm';

function SoldPrices() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const emirate = params.get('emirate') ?? '';
  const [text, setText] = useState(q);
  const [data, setData] = useState<Result | null>(null);

  useEffect(() => {
    let cancelled = false;
    setData(null); // eslint-disable-line react-hooks/set-state-in-effect -- reset while loading
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (category) p.set('category', category);
    if (emirate) p.set('emirate', emirate);
    apiCall(`/price-guide/sold?${p}`)
      .then((r) => !cancelled && setData(r.data))
      .catch(() => !cancelled && setData({ count: 0, median: null, low: null, high: null, items: [] }));
    return () => { cancelled = true; };
  }, [q, category, emirate]);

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
    <>
      <section className="relative isolate overflow-hidden bg-linear-to-br from-emerald-600 to-teal-700 px-4 py-10 text-white">
        <HeroBackdrop />
        <div className="mx-auto max-w-5xl">
          <h1 className="flex items-center gap-2 text-3xl font-bold"><BadgeCheck className="h-7 w-7" aria-hidden="true" /> Sold prices</h1>
          <p className="mt-2 max-w-2xl text-emerald-50">What similar things sold for on Suqly in the past 12 months. Use it to price your ad or check a deal.</p>
          <form onSubmit={submit} className="mt-5 flex max-w-xl gap-2" role="search">
            <label className="sr-only" htmlFor="sold-q">What are you pricing?</label>
            <input id="sold-q" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. iPhone 13, sofa, Nissan Patrol" className="min-w-0 flex-1 rounded-xl px-4 py-3 text-gray-900" />
            <button className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 font-semibold text-emerald-700"><Search className="h-4 w-4" aria-hidden="true" />Check</button>
          </form>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-5 flex flex-wrap gap-2">
          <select aria-label="Category" value={category} onChange={(e) => update({ category: e.target.value })} className={field}>
            <option value="">All categories</option>
            {CATS.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <select aria-label="Emirate" value={emirate} onChange={(e) => update({ emirate: e.target.value })} className={field}>
            <option value="">All emirates</option>
            {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </select>
        </div>

        {data === null && <p className="text-gray-600" aria-live="polite">Loading…</p>}
        {data && (
          <>
            <div className="mb-6 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100" aria-live="polite">
              {data.median !== null ? (
                <>
                  <p className="text-sm text-gray-600">Typical sold price{q ? ` for “${q}”` : ''}</p>
                  <p className="mt-1 text-3xl font-bold text-gray-900">{aed(data.median)}</p>
                  <p className="mt-1 text-sm text-gray-700">Most sold between {aed(data.low)} and {aed(data.high)}, from {data.count} sales.</p>
                </>
              ) : (
                <p className="text-gray-700">{data.count === 0 ? 'No sales found yet. Try fewer words or another category.' : `Only ${data.count} sale${data.count === 1 ? '' : 's'} found, too few for a typical price. They are listed below.`}</p>
              )}
              <p className="mt-3 text-xs text-gray-500">Prices are the last asking price when the seller marked the ad as sold; the final agreed price may differ.</p>
            </div>
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-gray-100">
              {data.items.map((it) => {
                const summary = attributeSummary(it.category, it.attributes);
                return (
                  <li key={it.id}>
                    <Link href={`/listings/${it.id}`} className="flex items-center gap-3 p-3 hover:bg-gray-50">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {it.thumbnail && <img src={it.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-gray-900">{it.title}</p>
                        {summary && <p className="truncate text-xs text-gray-600">{summary}</p>}
                        <p className="text-xs text-gray-500">{findEmirate(it.emirate ?? '')?.name ?? 'UAE'} · sold {timeAgo(it.soldAt)}</p>
                      </div>
                      <p className="shrink-0 font-bold text-gray-900">{aed(it.price)}</p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <p className="mt-6 text-sm text-gray-600">
          Selling? <Link href="/sell" className="font-semibold text-emerald-700 hover:underline">Post your ad</Link>. Pricing a car? Try the <Link href="/tools/car-value" className="font-semibold text-emerald-700 hover:underline">car value tool</Link>.
        </p>
      </section>
    </>
  );
}

export default function SoldClient({ fallback }: { fallback?: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <Suspense fallback={fallback}>
        <SoldPrices />
      </Suspense>
      <Footer />
    </main>
  );
}
