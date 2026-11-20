'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { Car } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { findEmirate } from '@/lib/site';
import { CAR_MAKES, CAR_MODELS, CAR_YEARS, makeSlug } from '@/lib/verticals';

type Result = {
  query: { make: string; model: string | null; year: number; mileage: number | null };
  basis: 'model' | 'make';
  sample: number;
  estimate: { low: number; mid: number; high: number; confidence: 'good' | 'fair' | 'low' } | null;
  comparables: { id: number; title: string; price: number; year: number; mileage: number | null; emirate: string }[];
};

const field = 'mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-gray-900 focus:border-blue-500 focus:outline-hidden focus:ring-4 focus:ring-blue-100';
const aed = (n: number) => `AED ${n.toLocaleString('en-US')}`;
const CONFIDENCE = { good: 'Based on many similar ads', fair: 'Based on a handful of similar ads', low: 'Based on only a few ads: treat as a rough guide' };

export default function CarValuePage() {
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [mileage, setMileage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!make || !year) return setError('Choose the make and year.');
    setBusy(true);
    setError('');
    try {
      const q = new URLSearchParams({ make, year, ...(model ? { model } : {}), ...(mileage ? { mileage } : {}) });
      const res = await apiCall(`/price-guide/motors/value?${q}`);
      setResult(res.data);
    } catch (err) {
      setError((err as Error).message || 'Could not check the value. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const r = result;
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="mx-auto max-w-3xl px-4 py-10">
        <Link href="/tools" className="text-sm font-semibold text-blue-600">← Free tools</Link>
        <h1 className="mt-2 flex items-center gap-2 text-3xl font-bold text-gray-900"><Car className="h-7 w-7 text-blue-600" aria-hidden="true" /> What&apos;s my car worth?</h1>
        <p className="mt-2 text-gray-600">A fair asking-price range from similar cars advertised on Suqly in the last 12 months, adjusted for year and mileage.</p>

        <form onSubmit={submit} className="mt-6 grid gap-4 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-gray-700">
            Make
            <select value={make} onChange={(e) => { setMake(e.target.value); setModel(''); }} className={field}>
              <option value="">Choose a make</option>
              {CAR_MAKES.filter((m) => m !== 'Other').map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-gray-700">
            Model
            <select value={model} onChange={(e) => setModel(e.target.value)} disabled={!make} className={field}>
              <option value="">{make ? 'Any model' : 'Choose a make first'}</option>
              {(CAR_MODELS[make] ?? []).map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-gray-700">
            Year
            <select value={year} onChange={(e) => setYear(e.target.value)} className={field}>
              <option value="">Choose the year</option>
              {CAR_YEARS.slice(0, 30).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-gray-700">
            Mileage (km, optional)
            <input type="number" inputMode="numeric" min={0} value={mileage} onChange={(e) => setMileage(e.target.value)} placeholder="e.g. 85000" className={field} />
          </label>
          {error && <p role="alert" className="text-sm font-medium text-red-600 sm:col-span-2">{error}</p>}
          <button disabled={busy} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:col-span-2">{busy ? 'Checking…' : 'Check the value'}</button>
        </form>

        {r && (
          <div className="mt-6 space-y-4" aria-live="polite">
            {r.estimate ? (
              <div className="rounded-3xl bg-linear-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-lg">
                <p className="text-sm text-blue-100">{r.query.year} {r.query.make} {r.query.model ?? ''}{r.query.mileage != null ? ` · ${r.query.mileage.toLocaleString('en-US')} km` : ''}</p>
                <p className="mt-2 text-4xl font-bold">{aed(r.estimate.mid)}</p>
                <p className="mt-1 text-blue-100">Usual range {aed(r.estimate.low)} – {aed(r.estimate.high)}</p>
                <p className="mt-3 text-xs text-blue-100">{CONFIDENCE[r.estimate.confidence]} ({r.sample}){r.basis === 'make' && r.query.model ? `; not enough ${r.query.model} ads, so other ${r.query.make} models were used.` : '.'} Asking prices, not a dealer offer.</p>
              </div>
            ) : (
              <p className="rounded-2xl bg-white p-5 text-gray-700 ring-1 ring-gray-100">Not enough similar cars on Suqly yet to give a fair range. Try without the model, or check again soon.</p>
            )}
            {r.comparables.length > 0 && (
              <div className="rounded-2xl bg-white p-5 ring-1 ring-gray-100">
                <h2 className="font-bold text-gray-900">Similar cars</h2>
                <ul className="mt-2 divide-y divide-gray-100 text-sm">
                  {r.comparables.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                      <Link href={`/listings/${c.id}`} className="min-w-0 truncate font-medium text-blue-700 hover:underline">{c.title}</Link>
                      <span className="shrink-0 text-right text-gray-700">{aed(c.price)}<span className="block text-xs text-gray-500">{c.year}{c.mileage != null ? ` · ${c.mileage.toLocaleString('en-US')} km` : ''} · {findEmirate(c.emirate)?.name ?? c.emirate}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <Link href="/sell/new?category=motors" className="rounded-xl bg-amber-400 px-5 py-3 font-semibold text-gray-900 hover:bg-amber-300">Sell your car for free</Link>
              <Link href={`/motors/${makeSlug(r.query.make)}`} className="rounded-xl bg-white px-5 py-3 font-semibold text-gray-800 ring-1 ring-gray-200">Browse {r.query.make} cars</Link>
            </div>
          </div>
        )}
      </section>
      <Footer />
    </main>
  );
}
