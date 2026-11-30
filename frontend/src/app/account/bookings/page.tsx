'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, Inbox, Loader2, MessageCircle, Send } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { timeAgo } from '@/lib/site';
import { BOOKING_STATUS, prettyDay, SLOTS } from '@/lib/bookings';
import HeroBackdrop from '@/components/HeroBackdrop';

type Booking = {
  id: number; status: string; day: string; slot: string; area: string | null; note: string | null; providerNote: string | null;
  createdAt: string; customerId: number; providerId: number;
  service: { id: number; title: string; open: boolean } | null;
};

function Status({ status }: { status: string }) {
  const s = BOOKING_STATUS[status] ?? BOOKING_STATUS.requested;
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.tone}`}>{s.label}</span>;
}

function Bookings() {
  const params = useSearchParams();
  const [tab, setTab] = useState<'mine' | 'requests'>(params.get('tab') === 'requests' ? 'requests' : 'mine');
  const [signedIn, setSignedIn] = useState(true);
  const [mine, setMine] = useState<Booking[] | null>(null);
  const [requests, setRequests] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const [declining, setDeclining] = useState<number | null>(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      setSignedIn(false);
      return;
    }
    apiCall('/bookings/mine').then((r) => setMine(r.data ?? [])).catch(() => { setMine([]); setError('Could not load your bookings. Refresh to try again.'); });
    apiCall('/bookings/received').then((r) => setRequests(r.data ?? [])).catch(() => setRequests([]));
  }, []);

  // Providers with requests but no bookings of their own start on the Requests tab.
  useEffect(() => {
    if (mine && requests && !mine.length && requests.length && !params.get('tab')) setTab('requests');
  }, [mine, requests, params]);

  async function act(id: number, action: 'accept' | 'decline' | 'complete' | 'cancel', note?: string) {
    setBusy(id);
    setError('');
    try {
      const r = await apiCall(`/bookings/${id}/${action}`, { method: 'POST', body: JSON.stringify({ note }) });
      const status = r.data?.status;
      const update = (list: Booking[] | null) => list?.map((b) => (b.id === id ? { ...b, status, providerNote: note || b.providerNote } : b)) ?? null;
      setMine(update);
      setRequests(update);
      setDeclining(null);
      setReason('');
    } catch (err) {
      setError((err as Error).message.startsWith('API Error') ? 'Could not update the booking. Try again.' : (err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!signedIn) {
    return (
      <section className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Sign in to see your bookings</h1>
        <Link href="/auth?next=/account/bookings" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md">
          Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  const list = tab === 'mine' ? mine : requests;
  const openRequests = requests?.filter((b) => b.status === 'requested').length ?? 0;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-linear-to-br from-emerald-600 via-teal-600 to-cyan-600 text-white">
        <HeroBackdrop />
        <div className="max-w-5xl mx-auto px-4 py-10 flex items-center gap-4">
          <span className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
            <CalendarDays className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-3xl font-bold">My bookings</h1>
            <p className="mt-1 text-emerald-50">Services you booked, and booking requests for your service ads.</p>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="inline-flex rounded-xl bg-white p-1 shadow-xs ring-1 ring-gray-100" role="tablist" aria-label="Bookings">
          {([['mine', 'Booked by me', Send, mine?.length ?? 0], ['requests', 'Requests', Inbox, openRequests]] as const).map(([key, text, Icon, n]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === key ? 'bg-emerald-600 text-white shadow' : 'text-gray-600 hover:text-gray-900'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {text} <span className={tab === key ? 'text-emerald-100' : 'text-gray-400'}>{n}</span>
            </button>
          ))}
        </div>

        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {list === null ? (
          <div className="flex justify-center py-16 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
        ) : !list.length ? (
          <div className="mt-6 rounded-2xl bg-white p-10 text-center shadow-xs ring-1 ring-gray-100">
            {tab === 'mine' ? (
              <>
                <p className="font-semibold text-gray-900">No bookings yet</p>
                <p className="mt-1 text-sm text-gray-500">Find a cleaner, AC technician, mover or tutor and tap Book now on their ad.</p>
                <Link href="/services" className="mt-5 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Browse services</Link>
              </>
            ) : (
              <>
                <p className="font-semibold text-gray-900">No booking requests yet</p>
                <p className="mt-1 text-sm text-gray-500">Post a service ad and customers can book a day and time with you.</p>
                <Link href="/sell/new" className="mt-5 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Post a service</Link>
              </>
            )}
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {list.map((b) => {
              const other = tab === 'mine' ? b.providerId : b.customerId;
              return (
                <li key={b.id} className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100 sm:p-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      {b.service ? (
                        <Link href={`/listings/${b.service.id}`} className="font-semibold text-gray-900 hover:underline">{b.service.title}</Link>
                      ) : (
                        <span className="font-semibold text-gray-500">Service ad removed</span>
                      )}
                      <p className="mt-0.5 text-sm font-medium text-gray-800">{prettyDay(b.day)} · {SLOTS[b.slot] ?? b.slot}</p>
                      <p className="mt-0.5 text-xs text-gray-500">{[b.area, `requested ${timeAgo(b.createdAt).replace(/^Just now$/, 'just now')}`].filter(Boolean).join(' · ')}</p>
                    </div>
                    <Status status={b.status} />
                  </div>
                  {b.note && <p className="mt-3 whitespace-pre-line rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">{b.note}</p>}
                  {b.providerNote && <p className="mt-2 text-sm text-gray-600"><span className="font-medium">Provider:</span> {b.providerNote}</p>}

                  {declining === b.id ? (
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input value={reason} onChange={(e) => setReason(e.target.value.slice(0, 500))} placeholder="Reason (optional), e.g. fully booked that day" className="flex-1 rounded-lg border-2 border-gray-200 px-3 py-2 text-sm" />
                      <button type="button" disabled={busy === b.id} onClick={() => act(b.id, 'decline', reason)} className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Decline</button>
                      <button type="button" onClick={() => setDeclining(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-600">Back</button>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {b.service && (
                        <Link href={`/messages/${other}?listing=${b.service.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                          <MessageCircle className="h-4 w-4" aria-hidden="true" /> Message
                        </Link>
                      )}
                      {tab === 'requests' && b.status === 'requested' && (
                        <>
                          <button type="button" disabled={busy === b.id} onClick={() => act(b.id, 'accept')} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">Accept</button>
                          <button type="button" onClick={() => { setDeclining(b.id); setReason(''); }} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-rose-50 hover:text-rose-700">Decline</button>
                        </>
                      )}
                      {tab === 'requests' && b.status === 'accepted' && (
                        <button type="button" disabled={busy === b.id} onClick={() => act(b.id, 'complete')} className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50">Mark done</button>
                      )}
                      {tab === 'mine' && (b.status === 'requested' || b.status === 'accepted') && (
                        <button
                          type="button"
                          disabled={busy === b.id}
                          onClick={() => confirm('Cancel this booking? The provider will be told.') && act(b.id, 'cancel')}
                          className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                        >
                          Cancel booking
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

export default function BookingsPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <Suspense>
        <Bookings />
      </Suspense>
      <Footer />
    </main>
  );
}
