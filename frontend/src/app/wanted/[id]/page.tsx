'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { CATEGORIES, findEmirate, timeAgo } from '@/lib/site';

type Wanted = { id: number; userId: number; title: string; description: string | null; category: string; emirate: string; budget: number | null; status: string; replies: number; createdAt: string; expiresAt: string; poster: string };
type MyAd = { id: number; title: string; status: string };

export default function WantedDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [w, setW] = useState<Wanted | null>(null);
  const [missing, setMissing] = useState(false);
  const [me, setMe] = useState<number | null>(null);
  const [ads, setAds] = useState<MyAd[]>([]);
  const [pick, setPick] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    apiCall(`/wanted/${id}`).then((r) => setW(r.data)).catch(() => setMissing(true));
    if (localStorage.getItem('auth_token')) {
      apiCall('/users/me').then((r) => setMe(Number((r.data ?? r).id))).catch(() => null);
      apiCall('/listings/mine').then((r) => setAds(((r.data ?? r) as MyAd[]).filter((a) => a.status === 'active' || a.status === 'reserved'))).catch(() => null);
    }
  }, [id]);

  async function respond() {
    if (!pick) return setNote('Choose one of your ads.');
    setBusy(true);
    setNote('');
    try {
      const r = await apiCall(`/wanted/${id}/respond`, { method: 'POST', body: JSON.stringify({ listingId: Number(pick), message: msg }) });
      router.push(`/messages/${w!.userId}?listing=${r.data.listingId}`);
    } catch (err) {
      setNote((err as Error).message || 'Could not send. Try again.');
      setBusy(false);
    }
  }

  async function close() {
    await apiCall(`/wanted/${id}/close`, { method: 'POST' }).catch(() => null);
    setW((x) => (x ? { ...x, status: 'closed' } : x));
  }

  const open = w && w.status === 'open' && new Date(w.expiresAt) > new Date();
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="mx-auto max-w-2xl px-4 py-10">
        <Link href="/wanted" className="text-sm font-semibold text-indigo-600">← All requests</Link>
        {missing && <p className="mt-6 text-gray-700">This request was not found.</p>}
        {w && (
          <article className="mt-3 rounded-3xl bg-white p-6 shadow-xs ring-1 ring-gray-100">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-fuchsia-700"><Megaphone className="h-4 w-4" aria-hidden="true" /> Wanted · {CATEGORIES.find((c) => c.slug === w.category)?.name}</p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">{w.title}</h1>
            <p className="mt-1 text-sm text-gray-500">{w.poster} · {findEmirate(w.emirate)?.name ?? w.emirate} · {timeAgo(w.createdAt)}</p>
            {w.description && <p className="mt-4 whitespace-pre-line text-gray-700">{w.description}</p>}
            <p className="mt-4 font-semibold text-gray-900">{w.budget ? `Budget up to AED ${w.budget.toLocaleString('en-US')}` : 'Budget open'}</p>
            {!open && <p className="mt-4 rounded-xl bg-gray-100 px-4 py-2 text-sm text-gray-700">This request is closed.</p>}

            {open && me === w.userId && (
              <div className="mt-5 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-900">
                This is your request. {w.replies} seller{w.replies === 1 ? '' : 's'} replied; their messages are in <Link href="/messages" className="font-semibold underline">Messages</Link>.
                <button type="button" onClick={close} className="ml-2 font-semibold underline">Close it</button>
              </div>
            )}
            {open && me !== w.userId && (
              <div className="mt-6 border-t border-gray-100 pt-5">
                <h2 className="font-bold text-gray-900">Have it? Reply with your ad</h2>
                {me === null ? (
                  <p className="mt-2 text-sm"><Link href={`/auth?next=/wanted/${w.id}`} className="font-semibold text-indigo-600">Sign in</Link> to reply.</p>
                ) : ads.length === 0 ? (
                  <p className="mt-2 text-sm text-gray-700">You have no live ads. <Link href={`/sell/new?category=${w.category}`} className="font-semibold text-indigo-600">Post an ad</Link> first, then reply here.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    <select value={pick} onChange={(e) => setPick(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2" aria-label="Your ad">
                      <option value="">Choose one of your ads</option>
                      {ads.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                    </select>
                    <textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={500} rows={2} placeholder="A short note (optional)" className="w-full rounded-lg border border-gray-300 px-3 py-2" />
                    <button type="button" disabled={busy} onClick={respond} className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Sending…' : 'Send my ad'}</button>
                  </div>
                )}
                {note && <p role="alert" className="mt-2 text-sm text-red-600">{note}</p>}
              </div>
            )}
          </article>
        )}
      </section>
      <Footer />
    </main>
  );
}
