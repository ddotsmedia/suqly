'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BriefcaseBusiness, CheckCircle2, FileText, Loader2, Sparkles, Users } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { APPLICATION_STATUS, JobProfile } from '@/lib/jobs';
import { aiJobs, useAiJobs } from './ai';

// "Apply now" on a job ad: sends the person's job profile (and CV) with an optional note.
export function ApplyForJob({ listingId, title, questions = [] }: { listingId: number; title: string; questions?: string[] }) {
  const [state, setState] = useState<'loading' | 'signed-out' | 'ready'>('loading');
  const [profile, setProfile] = useState<JobProfile | null>(null);
  const [applied, setApplied] = useState<{ status: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [answers, setAnswers] = useState<string[]>([]);
  const ai = useAiJobs();
  const [drafting, setDrafting] = useState(false);
  async function draftNote() {
    setDrafting(true);
    setError('');
    try {
      setNote((await aiJobs<{ note: string }>(`cover-note/${listingId}`)).note.slice(0, 1000));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDrafting(false);
    }
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const back = `/listings/${listingId}`;

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) return setState('signed-out');
    Promise.all([apiCall('/job-applications/profile'), apiCall(`/job-applications/for/${listingId}`)])
      .then(([p, a]) => {
        setProfile(p.data ?? null);
        setApplied(a.data && a.data.status !== 'withdrawn' ? a.data : null);
        setState('ready');
      })
      .catch(() => setState('ready'));
  }, [listingId]);

  async function submit() {
    if (questions.some((_, i) => !answers[i]?.trim())) return setError('Answer every question from the employer.');
    setBusy(true);
    setError('');
    try {
      await apiCall(`/job-applications/apply/${listingId}`, { method: 'POST', body: JSON.stringify({ coverNote: note, answers }) });
      setApplied({ status: 'submitted' });
      setOpen(false);
    } catch (err) {
      setError((err as Error).message.startsWith('API Error') ? 'Could not send your application. Try again.' : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const primary = 'flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700';
  if (state === 'loading') return <div className={`${primary} opacity-60`}><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Apply now</div>;
  if (state === 'signed-out') {
    return <Link href={`/auth?next=${encodeURIComponent(back)}`} className={primary}><BriefcaseBusiness className="h-4 w-4" aria-hidden="true" /> Sign in to apply</Link>;
  }
  if (applied) {
    const s = APPLICATION_STATUS[applied.status] ?? APPLICATION_STATUS.submitted;
    return (
      <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm ring-1 ring-emerald-200">
        <p className="flex items-center gap-2 font-semibold text-emerald-900"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> You applied for this job</p>
        <p className="mt-1 text-emerald-800">Status: {s.label}. <Link href="/account/applications" className="font-medium underline">My job applications</Link></p>
      </div>
    );
  }
  const ready = profile && (profile.cv || profile.summary);
  if (!ready) {
    return (
      <div className="space-y-2">
        <Link href={`/account/job-profile?next=${encodeURIComponent(back)}`} className={primary}>
          <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" /> Apply now
        </Link>
        <p className="text-center text-xs text-gray-500">{profile ? 'Add your CV or a short summary to your job profile first.' : 'You’ll create a job profile first. It takes a minute and is reused for every job.'}</p>
      </div>
    );
  }
  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className={primary}><BriefcaseBusiness className="h-4 w-4" aria-hidden="true" /> Apply now</button>;
  }
  return (
    <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-gray-200">
      <p className="text-sm font-semibold text-gray-900">Apply for &ldquo;{title}&rdquo;</p>
      <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
        <p className="font-medium text-gray-900">{profile!.fullName}</p>
        {profile!.headline && <p>{profile!.headline}</p>}
        <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" /> {profile!.cv ? `CV: ${profile!.cv.fileName}` : 'No CV, your summary is sent'}
          {' · '}<Link href={`/account/job-profile?next=${encodeURIComponent(back)}`} className="text-blue-600 hover:underline">Edit profile</Link>
        </p>
      </div>
      {questions.map((q, i) => (
        <label key={q} className="block">
          <span className="text-sm font-medium text-gray-800">{q} *</span>
          <input value={answers[i] ?? ''} maxLength={500} onChange={(e) => setAnswers((a) => { const n = [...a]; n[i] = e.target.value; return n; })} className="mt-1.5 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm outline-hidden focus:border-blue-500" />
        </label>
      ))}
      <label className="block">
        <span className="flex items-center justify-between gap-2 text-sm font-medium text-gray-800">
          Note to the employer (optional)
          {ai && (
            <button type="button" disabled={drafting} onClick={draftNote} className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline disabled:opacity-50">
              {drafting ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />} Draft with AI
            </button>
          )}
        </span>
        <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 1000))} rows={3} placeholder="Why you're a good fit, and when you can start." className="mt-1.5 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm outline-hidden focus:border-blue-500" />
      </label>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={submit} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Send application
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-xl px-4 py-2.5 font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
      </div>
    </div>
  );
}

// For the owner of a job ad: how many people applied, and a link to them.
export function JobApplicantsLink({ listingId }: { listingId: number }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    apiCall('/job-applications/counts', { method: 'POST', body: JSON.stringify({ listingIds: [listingId] }) })
      .then((r) => setN(Number(r.data?.[listingId] ?? 0)))
      .catch(() => setN(0));
  }, [listingId]);
  return (
    <Link href={`/account/applications?tab=received&listing=${listingId}`} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
      <Users className="h-4 w-4" aria-hidden="true" /> {n === null ? 'Applicants' : `${n} applicant${n === 1 ? '' : 's'}`}
    </Link>
  );
}
