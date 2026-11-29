'use client';

import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { AI_NOTE, aiJobs, useAiJobs } from './ai';

type Written = { title: string; description: string; descriptionAr: string };

// On the post-an-ad form for jobs: a few notes in, a full job ad (English, optional Arabic) out.
export default function AiJobWriter({ title, emirate, jobType, onUse }: { title: string; emirate?: string; jobType?: string; onUse: (r: { title: string; description: string }) => void }) {
  const on = useAiJobs();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Written | null>(null);
  const [withArabic, setWithArabic] = useState(true);
  if (!on) return null;

  async function run() {
    setBusy(true);
    setError('');
    try {
      setResult(await aiJobs<Written>('write-ad', { title, notes, emirate, jobType }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-1.5 text-sm font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100">
        <Sparkles className="h-4 w-4" aria-hidden="true" /> Write the job ad with AI
      </button>
    );
  }
  return (
    <div className="space-y-3 rounded-xl bg-violet-50/60 p-4 ring-1 ring-violet-200">
      <label className="block text-sm font-medium text-gray-800">
        A few words about the job
        <textarea value={notes} onChange={(e) => setNotes(e.target.value.slice(0, 1500))} rows={3} placeholder="e.g. Delivery driver with bike licence, 6 days a week, Al Quoz, 1 year UAE experience, accommodation provided" className="mt-1.5 w-full rounded-lg border-2 border-gray-200 bg-white px-3 py-2 text-sm outline-hidden focus:border-violet-500" />
      </label>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {result && (
        <div className="space-y-2 rounded-lg bg-white p-3 text-sm ring-1 ring-gray-200">
          <p className="font-semibold text-gray-900">{result.title}</p>
          <p className="whitespace-pre-line text-gray-700">{result.description}</p>
          {result.descriptionAr && (
            <label className="flex items-center gap-2 text-gray-700"><input type="checkbox" checked={withArabic} onChange={(e) => setWithArabic(e.target.checked)} className="h-4 w-4 rounded" /> Add the Arabic version below</label>
          )}
          <p className="text-xs text-gray-500">{AI_NOTE}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || (!title && notes.trim().length < 10)} onClick={run} className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />} {result ? 'Write again' : 'Write it'}
        </button>
        {result && (
          <button type="button" onClick={() => { onUse({ title: result.title, description: withArabic && result.descriptionAr ? `${result.description}\n\n${result.descriptionAr}` : result.description }); setOpen(false); }} className="rounded-lg bg-gray-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-gray-800">
            Use this
          </button>
        )}
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-white">Close</button>
      </div>
    </div>
  );
}
