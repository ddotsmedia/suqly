'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PlaneTakeoff } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import ShareLink from '@/components/ShareLink';
import { apiCall } from '@/lib/api';
import { absoluteUrl } from '@/lib/site';
import { currentUserId } from '@/lib/messagesSocket';

const field = 'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2';

export default function LeavingSaleSettings() {
  const [userId, setUserId] = useState<number | null | undefined>(undefined);
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [takeAll, setTakeAll] = useState('');
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) return setUserId(null);
    setUserId(currentUserId() ?? null);
    apiCall('/moving-sales/mine').then((r) => {
      if (!r.data) return;
      setDate(r.data.leavingDate);
      setNote(r.data.note ?? '');
      setTakeAll(r.data.takeAllPrice ? String(r.data.takeAllPrice) : '');
      setLive(true);
    }).catch(() => setMessage('Could not load your sale. Refresh to try again.'));
  }, []);

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setMessage('');
    try {
      await work();
      setMessage(done);
    } catch (e) {
      setMessage((e as Error).message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }
  const save = () => run(async () => {
    await apiCall('/moving-sales/mine', { method: 'PUT', body: JSON.stringify({ leavingDate: date, note, takeAllPrice: takeAll }) });
    setLive(true);
  }, 'Saved. Your sale page is live.');
  const stop = () => run(async () => {
    await apiCall('/moving-sales/mine', { method: 'DELETE' });
    setLive(false);
  }, 'Your sale page is closed. Your ads are still live.');

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="Your leaving sale" subtitle="All your Goods and Motors ads on one page, with one link to share." icon={PlaneTakeoff} gradient="from-orange-600 to-rose-600" />
      <div className="mx-auto max-w-xl px-4 py-8">
        {userId === null ? (
          <p className="text-center text-gray-700"><Link href="/auth?next=/account/leaving-sale" className="font-semibold text-orange-700 hover:underline">Sign in</Link> to create your sale page.</p>
        ) : userId === undefined ? null : (
          <form className="space-y-4 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-200" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <label className="block text-sm font-semibold text-gray-700">Leaving date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label>
            <label className="block text-sm font-semibold text-gray-700">Note for buyers (optional)<textarea value={note} maxLength={300} rows={3} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Collection from Al Nahda, evenings only" className={field} /></label>
            <label className="block text-sm font-semibold text-gray-700">Price for everything, AED (optional)<input type="number" min={1} value={takeAll} onChange={(e) => setTakeAll(e.target.value)} className={field} /></label>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className="rounded-xl bg-orange-600 px-5 py-2.5 font-semibold text-white hover:bg-orange-500 disabled:opacity-50">{live ? 'Update' : 'Create sale page'}</button>
              {live && <button type="button" disabled={busy} onClick={stop} className="rounded-xl border border-gray-300 px-5 py-2.5 font-semibold text-gray-700">Close sale</button>}
            </div>
            {message && <p role="status" className="text-sm text-gray-700">{message}</p>}
            {live && (
              <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4 text-sm">
                <Link href={`/leaving/${userId}`} className="font-semibold text-orange-700 hover:underline">View your sale page</Link>
                <ShareLink url={absoluteUrl(`/leaving/${userId}`)} title="My leaving sale" className="font-semibold text-orange-700 hover:underline" />
              </div>
            )}
            <p className="text-sm text-gray-600">Items come from your live ads. <Link href="/sell/new?category=goods" className="font-semibold text-orange-700 hover:underline">Add an item</Link></p>
          </form>
        )}
      </div>
      <Footer />
    </main>
  );
}
