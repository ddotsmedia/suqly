'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { CATEGORIES, EMIRATES } from '@/lib/site';

const field = 'mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-gray-900 focus:border-indigo-500 focus:outline-hidden focus:ring-4 focus:ring-indigo-100';

export default function NewWantedPage() {
  const router = useRouter();
  const [f, setF] = useState({ title: '', description: '', category: 'goods', emirate: 'dubai', budget: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!localStorage.getItem('auth_token')) return router.push('/auth?next=/wanted/new');
    setBusy(true);
    setError('');
    try {
      const r = await apiCall('/wanted', { method: 'POST', body: JSON.stringify(f) });
      router.push(`/wanted/${r.data.id}`);
    } catch (err) {
      setError((err as Error).message || 'Could not post. Try again.');
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="mx-auto max-w-xl px-4 py-10">
        <Link href="/wanted" className="text-sm font-semibold text-indigo-600">← Wanted</Link>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">What are you looking for?</h1>
        <p className="mt-1 text-gray-600">Sellers who have it reply with their ad. Your post stays up for 30 days.</p>
        <form onSubmit={submit} className="mt-6 space-y-4 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100">
          <label className="block text-sm font-semibold text-gray-700">I want<input className={field} maxLength={120} value={f.title} onChange={set('title')} placeholder="e.g. Used iPhone 15, 256 GB" /></label>
          <label className="block text-sm font-semibold text-gray-700">Details (optional)<textarea className={field} rows={4} maxLength={1000} value={f.description} onChange={set('description')} placeholder="Condition, colour, size, when you need it" /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-gray-700">Category<select className={field} value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
            <label className="block text-sm font-semibold text-gray-700">Emirate<select className={field} value={f.emirate} onChange={set('emirate')}>{EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}</select></label>
          </div>
          <label className="block text-sm font-semibold text-gray-700">Budget up to (AED, optional)<input className={field} type="number" inputMode="numeric" min={0} value={f.budget} onChange={set('budget')} /></label>
          <p className="text-xs text-gray-500">No phone numbers or links: sellers reply through Suqly chat.</p>
          {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Posting…' : 'Post my request'}</button>
        </form>
      </section>
      <Footer />
    </main>
  );
}
