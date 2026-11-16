'use client';

import { Gauge } from 'lucide-react';
import { AdDraft, adStrength } from '@/lib/ad-strength';

const TONE = { Weak: 'bg-red-500', Fair: 'bg-amber-500', Good: 'bg-emerald-500', Great: 'bg-emerald-600' } as const;

export default function AdStrength({ draft }: { draft: AdDraft }) {
  const { score, label, tips } = adStrength(draft);
  return (
    <section aria-labelledby="ad-strength" className="rounded-2xl bg-white p-5 text-sm shadow-xs ring-1 ring-gray-100">
      <div className="flex items-center justify-between">
        <h3 id="ad-strength" className="flex items-center gap-1.5 font-semibold text-gray-900">
          <Gauge className="h-4 w-4 text-indigo-600" aria-hidden="true" /> Ad strength
        </h3>
        <span className="font-bold text-gray-900">{label}</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label={`Ad strength ${score} out of 100`}>
        <div className={`h-2 rounded-full transition-all duration-500 ${TONE[label]}`} style={{ width: `${Math.max(score, 4)}%` }} />
      </div>
      {tips.length > 0 ? (
        <ul className="mt-3 space-y-1.5 text-gray-600">
          {tips.map((t) => <li key={t} className="flex gap-2"><span aria-hidden="true" className="text-indigo-500">+</span>{t}</li>)}
        </ul>
      ) : (
        <p className="mt-3 text-emerald-700">Your ad has everything buyers look for.</p>
      )}
    </section>
  );
}
