'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CalendarCheck, CalendarDays, CheckCircle2, Loader2 } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { dubaiDay, prettyDay, SLOTS } from '@/lib/bookings';

const field = 'mt-1.5 w-full rounded-lg border-2 border-gray-200 px-3 py-2.5 text-sm outline-hidden focus:border-blue-500';

// "Book now" on a service ad: pick a day and part of the day; the provider accepts or declines.
export function BookService({ listingId, title }: { listingId: number; title: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(dubaiDay(1));
  const [slot, setSlot] = useState('morning');
  const [area, setArea] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ day: string; slot: string } | null>(null);

  useEffect(() => setSignedIn(!!localStorage.getItem('auth_token')), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiCall(`/bookings/request/${listingId}`, { method: 'POST', body: JSON.stringify({ day, slot, area, note }) });
      setDone({ day, slot });
      setOpen(false);
    } catch (err) {
      setError((err as Error).message.startsWith('API Error') ? 'Could not send the request. Try again.' : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const primary = 'flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700';
  if (signedIn === false) {
    return <Link href={`/auth?next=${encodeURIComponent(`/listings/${listingId}`)}`} className={primary}><CalendarDays className="h-4 w-4" aria-hidden="true" /> Sign in to book</Link>;
  }
  if (done) {
    return (
      <div role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm ring-1 ring-emerald-200">
        <p className="flex items-center gap-2 font-semibold text-emerald-900"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Booking request sent</p>
        <p className="mt-1 text-emerald-800">{prettyDay(done.day)}, {SLOTS[done.slot]}. We&apos;ll notify you when the provider replies. <Link href="/account/bookings" className="font-medium underline">My bookings</Link></p>
      </div>
    );
  }
  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className={primary}><CalendarDays className="h-4 w-4" aria-hidden="true" /> Book now</button>;
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <p className="text-sm font-semibold text-gray-900">Book &ldquo;{title}&rdquo;</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-gray-800">Date</span>
          <input type="date" required value={day} min={dubaiDay(0)} max={dubaiDay(90)} onChange={(e) => setDay(e.target.value)} className={field} />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-800">Time</span>
          <select value={slot} onChange={(e) => setSlot(e.target.value)} className={field}>
            {Object.entries(SLOTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-medium text-gray-800">Area</span>
        <input value={area} maxLength={200} onChange={(e) => setArea(e.target.value)} placeholder="e.g. JLT, Cluster D" className={field} />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-gray-800">Details (optional)</span>
        <textarea value={note} maxLength={1000} rows={3} onChange={(e) => setNote(e.target.value)} placeholder="What you need done. Don't share your full address until the booking is confirmed." className={field} />
      </label>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Send request
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-xl px-4 py-2.5 font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
      </div>
      <p className="text-xs text-gray-500">Nothing is paid on Suqly. You agree the price with the provider.</p>
    </form>
  );
}

// For the owner of a service ad: open booking requests, with a link to answer them.
export function BookingRequestsLink({ listingId }: { listingId: number }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    apiCall(`/bookings/pending/${listingId}`).then((r) => setN(Number(r.data?.count ?? 0))).catch(() => setN(0));
  }, [listingId]);
  return (
    <Link href="/account/bookings?tab=requests" className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
      <CalendarCheck className="h-4 w-4" aria-hidden="true" /> {n ? `${n} booking request${n === 1 ? '' : 's'}` : 'Booking requests'}
    </Link>
  );
}
