'use client';

import { useState } from 'react';
import { Plane } from 'lucide-react';
import { apiCall } from '@/lib/api';

interface Ad {
  id: number;
  status: string;
}

// Away mode: pause every live ad in one go (travel, busy period) and bring them all back later.
// Uses the batch status endpoint, which only moves the seller's own ads between active and paused.
export default function AwayMode({ listings, onChange }: { listings: Ad[]; onChange: (ids: number[], status: 'active' | 'paused') => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const active = listings.filter((l) => l.status === 'active').map((l) => l.id);
  const paused = listings.filter((l) => l.status === 'paused').map((l) => l.id);

  async function run(ids: number[], status: 'active' | 'paused') {
    if (!ids.length) return;
    if (status === 'paused' && !window.confirm(`Pause all ${ids.length} live ad${ids.length === 1 ? '' : 's'}? Buyers won't see them until you resume.`)) return;
    setBusy(true);
    setMessage('');
    try {
      // The API takes up to 100 ids per call.
      let done = 0;
      for (let i = 0; i < ids.length; i += 100) {
        const res = await apiCall('/listings/batch/status', { method: 'POST', body: JSON.stringify({ listingIds: ids.slice(i, i + 100), status }) });
        done += Number(res?.data?.updated_count ?? 0);
      }
      onChange(ids, status);
      setMessage(status === 'paused' ? `${done} ad${done === 1 ? '' : 's'} paused. Resume them when you're back.` : `${done} ad${done === 1 ? ' is' : 's are'} live again.`);
    } catch {
      setMessage('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const away = active.length === 0 && paused.length > 0;
  return (
    <section className="rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100" aria-labelledby="away-heading">
      <h2 id="away-heading" className="flex items-center gap-2 font-bold text-gray-900">
        <Plane className="h-4 w-4 text-sky-600" aria-hidden="true" /> Away mode
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        {away ? 'All your ads are paused, so buyers aren’t left waiting for replies.' : 'Travelling or busy? Pause all your live ads in one tap and resume them later.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy || !active.length} onClick={() => run(active, 'paused')} className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
          Pause all ({active.length})
        </button>
        <button type="button" disabled={busy || !paused.length} onClick={() => run(paused, 'active')} className="rounded-lg border border-sky-600 px-3 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-50">
          Resume all ({paused.length})
        </button>
      </div>
      {message && <p className="mt-2 text-sm text-gray-700" role="status">{message}</p>}
    </section>
  );
}
