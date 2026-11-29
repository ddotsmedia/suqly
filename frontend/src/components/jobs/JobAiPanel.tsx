'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AlertTriangle, Languages, ListChecks, Loader2, MessagesSquare, Sparkles } from 'lucide-react';
import { AI_NOTE, aiJobs, useAiJobs } from './ai';

type Summary = { title: string; points: string[]; warning: string };
type Match = { score: number; met: string[]; missing: string[]; tip: string };
type Prep = { questions: { q: string; tip: string }[]; bring: string[] };
type Tool = 'en' | 'ar' | 'match' | 'prep';

// On a job ad, for job seekers: AI summary (English / Arabic), how they match, and interview prep.
export default function JobAiPanel({ listingId }: { listingId: number }) {
  const on = useAiJobs();
  const [tool, setTool] = useState<Tool | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<Partial<Record<Tool, unknown>>>({});
  if (!on) return null;

  let signedIn = false;
  try { signedIn = !!localStorage.getItem('auth_token'); } catch { /* blocked */ }

  async function open(t: Tool) {
    setTool(t);
    setError('');
    if (data[t] || !signedIn) return;
    setBusy(true);
    try {
      const r = t === 'en' || t === 'ar' ? await aiJobs<Summary>(`summary/${listingId}`, { lang: t }) : t === 'match' ? await aiJobs<Match>(`match/${listingId}`) : await aiJobs<Prep>(`interview-prep/${listingId}`);
      setData((d) => ({ ...d, [t]: r }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const tabs: [Tool, string, React.ComponentType<{ className?: string }>][] = [
    ['en', 'Quick summary', ListChecks], ['ar', 'ملخص بالعربية', Languages], ['match', 'How do I match?', Sparkles], ['prep', 'Interview prep', MessagesSquare],
  ];
  const summary = (tool === 'en' || tool === 'ar') ? (data[tool] as Summary | undefined) : undefined;
  const match = tool === 'match' ? (data.match as Match | undefined) : undefined;
  const prep = tool === 'prep' ? (data.prep as Prep | undefined) : undefined;

  return (
    <section className="mt-6 rounded-2xl bg-violet-50/50 p-4 ring-1 ring-violet-100" aria-labelledby="ai-job-heading">
      <h2 id="ai-job-heading" className="flex items-center gap-1.5 text-sm font-semibold text-violet-900"><Sparkles className="h-4 w-4" aria-hidden="true" /> AI help for this job</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {tabs.map(([t, text, Icon]) => (
          <button key={t} type="button" onClick={() => open(t)} aria-pressed={tool === t} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition ${tool === t ? 'bg-violet-600 text-white ring-violet-600' : 'bg-white text-violet-800 ring-violet-200 hover:ring-violet-400'}`}>
            <Icon className="h-4 w-4" aria-hidden="true" /> {text}
          </button>
        ))}
      </div>
      {tool && !signedIn && (
        <p className="mt-3 text-sm text-gray-700"><Link href={`/auth?next=${encodeURIComponent(`/listings/${listingId}`)}`} className="font-semibold text-violet-700 underline">Sign in</Link> to use AI help.{tool === 'match' && ' You also need a job profile.'}</p>
      )}
      {busy && <p className="mt-3 flex items-center gap-2 text-sm text-gray-600"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Thinking…</p>}
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}{tool === 'match' && /profile/i.test(error) && <> <Link href={`/account/job-profile?next=${encodeURIComponent(`/listings/${listingId}`)}`} className="font-semibold underline">Create it</Link></>}</p>}
      {summary && (
        <div className="mt-3 rounded-lg bg-white p-4 text-sm ring-1 ring-gray-200" dir={tool === 'ar' ? 'rtl' : 'ltr'} lang={tool === 'ar' ? 'ar' : 'en'}>
          {summary.title && <p className="font-semibold text-gray-900">{summary.title}</p>}
          <ul className="mt-2 list-disc space-y-1 ps-5 text-gray-700">{summary.points.map((p) => <li key={p}>{p}</li>)}</ul>
          {summary.warning && <p className="mt-3 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {summary.warning}</p>}
        </div>
      )}
      {match && (
        <div className="mt-3 rounded-lg bg-white p-4 text-sm ring-1 ring-gray-200">
          <div className="flex items-center gap-3">
            <span className={`text-2xl font-bold ${match.score >= 70 ? 'text-emerald-700' : match.score >= 40 ? 'text-amber-700' : 'text-rose-700'}`}>{match.score}%</span>
            <span className="text-gray-600">match with your job profile</span>
          </div>
          {match.met.length > 0 && <><p className="mt-3 font-semibold text-emerald-800">You have</p><ul className="mt-1 list-disc space-y-1 pl-5 text-gray-700">{match.met.map((m) => <li key={m}>{m}</li>)}</ul></>}
          {match.missing.length > 0 && <><p className="mt-3 font-semibold text-rose-800">Not clear from your profile</p><ul className="mt-1 list-disc space-y-1 pl-5 text-gray-700">{match.missing.map((m) => <li key={m}>{m}</li>)}</ul></>}
          {match.tip && <p className="mt-3 text-gray-700"><span className="font-semibold">Tip:</span> {match.tip}</p>}
        </div>
      )}
      {prep && (
        <div className="mt-3 rounded-lg bg-white p-4 text-sm ring-1 ring-gray-200">
          <ol className="list-decimal space-y-2 pl-5">{prep.questions.map((x) => <li key={x.q}><p className="font-medium text-gray-900">{x.q}</p><p className="text-gray-600">{x.tip}</p></li>)}</ol>
          {prep.bring.length > 0 && <p className="mt-3 text-gray-700"><span className="font-semibold">Bring:</span> {prep.bring.join(', ')}</p>}
        </div>
      )}
      {(summary || match || prep) && <p className="mt-2 text-xs text-gray-500">{AI_NOTE}</p>}
    </section>
  );
}
