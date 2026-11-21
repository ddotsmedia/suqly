'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { daysLeft, RENEW_WINDOW_DAYS } from '@/lib/seller-dashboard';

// Owner-only: shows when the ad ends and a free renew button in its last days, or after it ended.
export default function RenewAd({ id, status, expiresAt }: { id: number; status?: string; expiresAt?: string | null }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const ended = status === 'expired';
  const left = daysLeft(expiresAt);
  if (!ended && !((status === 'active' || status === 'reserved') && left !== null && left <= RENEW_WINDOW_DAYS)) return null;

  async function renew() {
    setState('busy');
    try {
      await apiCall(`/listings/${id}/renew`, { method: 'POST' });
      setState('done');
      setMessage(ended ? 'Your ad is live again for 90 days.' : 'Renewed: your ad stays live for another 90 days.');
    } catch (err) {
      setState('error');
      setMessage((err as Error).message || 'Could not renew. Try again.');
    }
  }

  return (
    <div className={`rounded-xl p-3 text-sm ${ended ? 'bg-red-50 text-red-900' : 'bg-amber-50 text-amber-900'}`}>
      {state === 'done' ? (
        <p role="status" className="font-semibold text-emerald-700">{message}</p>
      ) : (
        <>
          <p className="font-semibold">{ended ? 'This ad has ended and is not on Suqly.' : left !== null && left <= 0 ? 'This ad ends today.' : `This ad ends in ${left} day${left === 1 ? '' : 's'}.`}</p>
          <button type="button" onClick={renew} disabled={state === 'busy'} className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 font-semibold text-white hover:bg-gray-800 disabled:opacity-50">
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> {state === 'busy' ? 'Renewing…' : ended ? 'Publish again for free' : 'Renew for free'}
          </button>
          {state === 'error' && <p role="alert" className="mt-1 text-red-700">{message}</p>}
        </>
      )}
    </div>
  );
}
