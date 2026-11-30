'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Megaphone, Plus } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { CATEGORIES, EMIRATES, findEmirate, timeAgo } from '@/lib/site';
import HeroBackdrop from '@/components/HeroBackdrop';

type Wanted = { id: number; title: string; description: string | null; category: string; emirate: string; budget: number | null; replies: number; createdAt: string; poster: string };
const select = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm';

export default function WantedPage() {
  const [category, setCategory] = useState('');
  const [emirate, setEmirate] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Wanted[] | null>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setItems(null); // eslint-disable-line react-hooks/set-state-in-effect -- reset while loading
    const p = new URLSearchParams();
    if (category) p.set('category', category);
    if (emirate) p.set('emirate', emirate);
    if (query) p.set('q', query);
    apiCall(`/wanted?${p}`)
      .then((r) => { if (!cancelled) { setItems(r.data ?? []); setTotal(r.total ?? 0); } })
      .catch(() => !cancelled && setItems([]));
    return () => { cancelled = true; };
  }, [category, emirate, query]);

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-fuchsia-600 to-indigo-700 px-4 py-10 text-white">
        <HeroBackdrop />
        <div className="mx-auto max-w-5xl">
          <h1 className="flex items-center gap-2 text-3xl font-bold"><Megaphone className="h-7 w-7" aria-hidden="true" /> Wanted</h1>
          <p className="mt-2 max-w-2xl text-fuchsia-50">People say what they are looking for. Have it? Reply with your ad and start a chat.</p>
          <Link href="/wanted/new" className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-3 font-semibold text-indigo-700"><Plus className="h-4 w-4" aria-hidden="true" /> Post what you want</Link>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-8">
        <form className="mb-5 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search requests" className={`${select} min-w-0 flex-1`} />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={select} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
          <select value={emirate} onChange={(e) => setEmirate(e.target.value)} className={select} aria-label="Emirate"><option value="">All emirates</option>{EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}</select>
        </form>
        <p className="mb-3 text-sm text-gray-600" aria-live="polite">{items === null ? 'Loading…' : `${total} open request${total === 1 ? '' : 's'}`}</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {(items ?? []).map((w) => (
            <li key={w.id}>
              <Link href={`/wanted/${w.id}`} className="block h-full rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100 hover:ring-indigo-300">
                <p className="text-xs font-semibold uppercase tracking-wide text-fuchsia-700">Wanted · {CATEGORIES.find((c) => c.slug === w.category)?.name ?? w.category}</p>
                <p className="mt-1 font-semibold text-gray-900">{w.title}</p>
                {w.description && <p className="mt-1 line-clamp-2 text-sm text-gray-600">{w.description}</p>}
                <p className="mt-2 text-sm text-gray-700">{w.budget ? `Budget up to AED ${w.budget.toLocaleString('en-US')}` : 'Budget open'}</p>
                <p className="mt-2 text-xs text-gray-500">{w.poster} · {findEmirate(w.emirate)?.name ?? w.emirate} · {timeAgo(w.createdAt)}{w.replies ? ` · ${w.replies} repl${w.replies === 1 ? 'y' : 'ies'}` : ''}</p>
              </Link>
            </li>
          ))}
        </ul>
        {items?.length === 0 && <p className="text-gray-600">No requests match. <Link href="/wanted/new" className="font-semibold text-indigo-600">Post yours</Link> and sellers will reply.</p>}
      </section>
      <Footer />
    </main>
  );
}
