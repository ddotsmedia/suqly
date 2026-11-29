'use client';

import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { AI_NOTE, aiJobs, useAiJobs } from './ai';

type Filled = { fullName: string; headline: string; experienceYears: number | null; skills: string; summary: string };
type Review = { strengths: string[]; improvements: string[]; headline: string };

// On "My job profile", once a CV is uploaded: fill the form from the CV, or get CV tips.
// The CV goes to the AI only when the person presses a button.
export default function AiCvTools({ onFill }: { onFill: (f: Filled) => void }) {
  const on = useAiJobs();
  const [busy, setBusy] = useState<'' | 'fill' | 'review'>('');
  const [error, setError] = useState('');
  const [review, setReview] = useState<Review | null>(null);
  if (!on) return null;

  async function run(kind: 'fill' | 'review') {
    setBusy(kind);
    setError('');
    try {
      if (kind === 'fill') onFill(await aiJobs<Filled>('read-cv'));
      else setReview(await aiJobs<Review>('cv-review'));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  }

  const btn = 'inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-1.5 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100 disabled:opacity-50';
  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!!busy} onClick={() => run('fill')} className={btn}>
          {busy === 'fill' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />} Fill my profile from my CV
        </button>
        <button type="button" disabled={!!busy} onClick={() => run('review')} className={btn}>
          {busy === 'review' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />} Tips to improve my CV
        </button>
      </div>
      <p className="text-xs text-gray-500">Uses AI to read your CV. Check the filled fields, then press Save profile.</p>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {review && (
        <div className="rounded-lg bg-white p-4 text-sm ring-1 ring-violet-200">
          {review.strengths.length > 0 && (<><p className="font-semibold text-emerald-800">What works</p><ul className="mt-1 list-disc space-y-1 pl-5 text-gray-700">{review.strengths.map((s) => <li key={s}>{s}</li>)}</ul></>)}
          <p className="mt-3 font-semibold text-violet-800">To improve</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-gray-700">{review.improvements.map((s) => <li key={s}>{s}</li>)}</ul>
          {review.headline && <p className="mt-3 text-gray-700"><span className="font-semibold">Suggested headline:</span> {review.headline}</p>}
          <p className="mt-3 text-xs text-gray-500">{AI_NOTE}</p>
        </div>
      )}
    </div>
  );
}
