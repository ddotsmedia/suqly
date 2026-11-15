'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { HandCoins } from 'lucide-react';
import { formatAed, offerSuggestions, readOfferInput } from '@/lib/offers';

// Opens the chat with the seller with an offer message ready to send.
export default function MakeOffer({ chatHref, price }: { chatHref: string; price: number | string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const [error, setError] = useState('');
  const suggestions = offerSuggestions(price);

  const go = (amount: number) => router.push(`${chatHref}&offer=${amount}`);

  function submit(e: FormEvent) {
    e.preventDefault();
    const r = readOfferInput(custom, price);
    if (r.error) return setError(r.error);
    go(r.amount!);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-blue-600 px-5 py-2.5 font-semibold text-blue-700 hover:bg-blue-50"
      >
        <HandCoins className="h-5 w-5" aria-hidden="true" /> Make an offer
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-2xl bg-linear-to-br from-blue-50 to-indigo-50 p-4 ring-1 ring-blue-100">
      <p className="flex items-center gap-2 font-semibold text-gray-900">
        <HandCoins className="h-5 w-5 text-blue-700" aria-hidden="true" /> Make an offer
      </p>
      <p className="mt-1 text-xs text-gray-600">Pick an amount or type your own. You can edit the message before sending.</p>
      {suggestions.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => go(s)}
              className="rounded-xl bg-white px-2 py-2 text-sm font-bold text-blue-700 shadow-xs ring-1 ring-blue-100 hover:ring-blue-400"
            >
              AED {formatAed(s)}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="mt-3 flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">Your offer in AED</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500">AED</span>
          <input
            inputMode="numeric"
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value);
              setError('');
            }}
            placeholder="Your price"
            className="w-full rounded-xl border border-gray-300 bg-white py-2 pl-11 pr-3 text-sm focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          Offer
        </button>
      </form>
      {error && <p className="mt-2 text-xs font-medium text-red-700" role="alert">{error}</p>}
    </div>
  );
}
