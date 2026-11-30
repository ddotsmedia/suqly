'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, Download, Inbox, Loader2, MessageCircle, Send, Sparkles, UserRound } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { EMIRATES, timeAgo } from '@/lib/site';
import { APPLICATION_STATUS, downloadCv, downloadInterview, Interview, interviewWhen, kb, VISA_STATUSES } from '@/lib/jobs';
import { aiJobs, useAiJobs } from '@/components/jobs/ai';
import HeroBackdrop from '@/components/HeroBackdrop';

type Sent = {
  id: number; status: string; appliedAt: string; coverNote: string | null;
  interview?: Interview | null; myNote?: string; followUpOn?: string | null;
  job: { id: number; title: string; company: string | null; emirate: string; open: boolean } | null;
};
type Received = {
  id: number; status: string; appliedAt: string; coverNote: string | null; applicantId: number;
  profile: { fullName?: string; headline?: string | null; emirate?: string | null; experienceYears?: number | null; visaStatus?: string | null; skills?: string | null; summary?: string | null };
  cv: { id: number; fileName: string; sizeBytes: number } | null;
  job: { id: number; title: string; open: boolean } | null;
  answers?: { q: string; a: string }[]; note?: string; aiScore?: number | null; aiReason?: string | null; interview?: Interview | null;
};

// Hiring stages, in order. "New" covers sent and viewed applications.
const STAGES = [
  ['all', 'All'], ['new', 'New'], ['shortlisted', 'Shortlisted'], ['interview', 'Interview'], ['offer', 'Offer'], ['rejected', 'Not selected'],
] as const;
type Stage = (typeof STAGES)[number][0];
const stageOf = (status: string): Stage => (status === 'submitted' || status === 'viewed' ? 'new' : (status as Stage));
const REJECT_TEMPLATE = 'Thank you for applying. We have chosen other candidates for this role and wish you the best in your job search.';

const emirateName = (slug?: string | null) => EMIRATES.find((e) => e.slug === slug)?.name ?? null;

function Status({ status }: { status: string }) {
  const s = APPLICATION_STATUS[status] ?? APPLICATION_STATUS.submitted;
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.tone}`}>{s.label}</span>;
}

function Applications() {
  const params = useSearchParams();
  const listingFilter = Number(params.get('listing')) || null;
  const [tab, setTab] = useState<'sent' | 'received'>(params.get('tab') === 'received' || listingFilter ? 'received' : 'sent');
  const [signedIn, setSignedIn] = useState(true);
  const [sent, setSent] = useState<Sent[] | null>(null);
  const [received, setReceived] = useState<Received[] | null>(null);
  const [job, setJob] = useState<number | null>(listingFilter);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const [stage, setStage] = useState<Stage>('all');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [bulk, setBulk] = useState<null | 'rejected' | 'shortlisted'>(null);
  const [bulkMsg, setBulkMsg] = useState(REJECT_TEMPLATE);
  const [bulkBusy, setBulkBusy] = useState(false);
  const ai = useAiJobs();
  const [inviting, setInviting] = useState<Received | null>(null);
  const [invite, setInvite] = useState({ date: '', time: '10:00', place: '', note: '' });
  const [inviteBusy, setInviteBusy] = useState(false);
  const [ranking, setRanking] = useState(false);
  const [bestFirst, setBestFirst] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      setSignedIn(false);
      return;
    }
    apiCall('/job-applications/sent').then((r) => setSent(r.data ?? [])).catch(() => { setSent([]); setError('Could not load your applications. Refresh to try again.'); });
    apiCall('/job-applications/received').then((r) => setReceived(r.data ?? [])).catch(() => setReceived([]));
  }, []);

  // Employers who received applications but never applied themselves start on that tab.
  useEffect(() => {
    if (sent && received && !sent.length && received.length && !params.get('tab')) setTab('received');
  }, [sent, received, params]);

  const jobs = useMemo(() => {
    const m = new Map<number, string>();
    received?.forEach((r) => r.job && m.set(r.job.id, r.job.title));
    return [...m.entries()];
  }, [received]);
  const forJob = (received ?? []).filter((r) => !job || r.job?.id === job);
  const shownReceived = forJob
    .filter((r) => stage === 'all' || stageOf(r.status) === stage)
    .sort((a, b) => (bestFirst ? (b.aiScore ?? -1) - (a.aiScore ?? -1) : 0));
  // AI ranking works on one job at a time.
  const rankJob = job ?? (jobs.length === 1 ? jobs[0][0] : null);

  async function rank() {
    if (!rankJob) return;
    setRanking(true);
    setError('');
    try {
      const r = await aiJobs<{ id: number; score: number; reason: string }[]>(`rank/${rankJob}`);
      const byId = new Map(r.map((x) => [x.id, x]));
      setReceived((list) => list?.map((a) => (byId.has(a.id) ? { ...a, aiScore: byId.get(a.id)!.score, aiReason: byId.get(a.id)!.reason } : a)) ?? null);
      setBestFirst(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRanking(false);
    }
  }
  const stageCount = (s: Stage) => (s === 'all' ? forJob.length : forJob.filter((r) => stageOf(r.status) === s).length);

  async function sendInvite() {
    if (!inviting) return;
    setInviteBusy(true);
    setError('');
    try {
      // Times are entered in UAE time (UTC+4, no daylight saving).
      const at = new Date(`${invite.date}T${invite.time || '10:00'}:00+04:00`).toISOString();
      const r = await apiCall(`/job-applications/${inviting.id}/interview`, { method: 'POST', body: JSON.stringify({ at, place: invite.place, note: invite.note }) });
      setReceived((list) => list?.map((a) => (a.id === inviting.id ? { ...a, status: 'interview', interview: r.data.interview } : a)) ?? null);
      setInviting(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setInviteBusy(false);
    }
  }

  async function replyInterview(id: number, reply: 'confirmed' | 'reschedule') {
    const note = reply === 'reschedule' ? prompt('Which days or times suit you better? (optional)') ?? '' : '';
    try {
      await apiCall(`/job-applications/${id}/interview-reply`, { method: 'POST', body: JSON.stringify({ reply, note }) });
      setSent((list) => list?.map((a) => (a.id === id && a.interview ? { ...a, interview: { ...a.interview, reply } } : a)) ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function saveMyNote(id: number, myNote: string, followUpOn: string) {
    try {
      await apiCall(`/job-applications/${id}/my-note`, { method: 'POST', body: JSON.stringify({ note: myNote, followUpOn }) });
      setSent((list) => list?.map((a) => (a.id === id ? { ...a, myNote, followUpOn: followUpOn || null } : a)) ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function saveNote(id: number, note: string) {
    try {
      await apiCall(`/job-applications/${id}/note`, { method: 'POST', body: JSON.stringify({ note }) });
      setReceived((list) => list?.map((a) => (a.id === id ? { ...a, note } : a)) ?? null);
    } catch {
      setError('Could not save the note. Try again.');
    }
  }

  async function runBulk() {
    if (!bulk || !picked.size) return;
    setBulkBusy(true);
    try {
      const ids = [...picked];
      await apiCall('/job-applications/bulk-status', { method: 'POST', body: JSON.stringify({ ids, status: bulk, message: bulk === 'rejected' ? bulkMsg : '' }) });
      setReceived((list) => list?.map((a) => (picked.has(a.id) ? { ...a, status: bulk } : a)) ?? null);
      setPicked(new Set());
      setBulk(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBulkBusy(false);
    }
  }

  async function withdraw(id: number) {
    if (!confirm('Withdraw this application? The employer will no longer see it.')) return;
    setBusy(id);
    try {
      await apiCall(`/job-applications/${id}/withdraw`, { method: 'POST' });
      setSent((list) => list?.map((a) => (a.id === id ? { ...a, status: 'withdrawn' } : a)) ?? null);
    } catch {
      setError('Could not withdraw. Try again.');
    } finally {
      setBusy(null);
    }
  }

  async function decide(id: number, status: string) {
    setBusy(id);
    try {
      await apiCall(`/job-applications/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
      setReceived((list) => list?.map((a) => (a.id === id ? { ...a, status } : a)) ?? null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!signedIn) {
    return (
      <section className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Sign in to see your job applications</h1>
        <Link href="/auth?next=/account/applications" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md">
          Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-linear-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white">
        <HeroBackdrop />
        <div className="max-w-5xl mx-auto px-4 py-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
              <BriefcaseBusiness className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-3xl font-bold">My job applications</h1>
              <p className="mt-1 text-blue-50">Jobs you applied for, and people who applied to your job ads.</p>
            </div>
          </div>
          <Link href="/account/job-profile" className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow hover:bg-blue-50 sm:self-auto">
            <UserRound className="h-4 w-4" aria-hidden="true" /> My job profile
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="inline-flex rounded-xl bg-white p-1 shadow-xs ring-1 ring-gray-100" role="tablist" aria-label="Applications">
          {([['sent', 'Applied', Send, sent?.length ?? 0], ['received', 'Applicants', Inbox, received?.length ?? 0]] as const).map(([key, text, Icon, n]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === key ? 'bg-blue-600 text-white shadow' : 'text-gray-600 hover:text-gray-900'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {text} <span className={tab === key ? 'text-blue-100' : 'text-gray-400'}>{n}</span>
            </button>
          ))}
        </div>

        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {tab === 'sent' && (
          sent === null ? (
            <div className="flex justify-center py-16 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
          ) : !sent.length ? (
            <div className="mt-6 rounded-2xl bg-white p-10 text-center shadow-xs ring-1 ring-gray-100">
              <p className="font-semibold text-gray-900">You haven&apos;t applied for any jobs yet</p>
              <p className="mt-1 text-sm text-gray-500">Create your job profile once, then tap Apply on any job ad.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link href="/jobs" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Browse jobs</Link>
                <Link href="/account/job-profile" className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50">My job profile</Link>
              </div>
            </div>
          ) : (
            <ul className="mt-6 space-y-3">
              {sent.map((a) => (
                <li key={a.id} className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    {a.job ? (
                      <Link href={`/listings/${a.job.id}`} className="font-semibold text-gray-900 hover:underline">{a.job.title}</Link>
                    ) : (
                      <span className="font-semibold text-gray-500">Job ad removed</span>
                    )}
                    <p className="mt-0.5 text-sm text-gray-500">
                      {[a.job?.company, emirateName(a.job?.emirate), `applied ${timeAgo(a.appliedAt).replace(/^Just now$/, 'just now')}`].filter(Boolean).join(' · ')}
                      {a.job && !a.job.open && ' · job closed'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <Status status={a.status} />
                    {a.status !== 'withdrawn' && a.status !== 'rejected' && (
                      <button type="button" disabled={busy === a.id} onClick={() => withdraw(a.id)} className="text-sm font-medium text-gray-500 hover:text-red-600 disabled:opacity-50">Withdraw</button>
                    )}
                  </div>
                  </div>
                  {a.interview && a.status === 'interview' && (
                    <div className="mt-3 rounded-xl bg-violet-50 p-3 text-sm text-violet-900 ring-1 ring-violet-100">
                      <p className="font-semibold">Interview: {interviewWhen(a.interview.at)} (UAE time)</p>
                      <p>{a.interview.place}</p>
                      {a.interview.note && <p className="mt-1 text-violet-800">{a.interview.note}</p>}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {a.interview.reply === 'confirmed' ? (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">You confirmed</span>
                        ) : (
                          <button type="button" onClick={() => replyInterview(a.id, 'confirmed')} className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700">Confirm</button>
                        )}
                        {a.interview.reply !== 'reschedule' && <button type="button" onClick={() => replyInterview(a.id, 'reschedule')} className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-violet-800 ring-1 ring-violet-200">Ask for another time</button>}
                        {a.interview.reply === 'reschedule' && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">You asked for another time</span>}
                        <button type="button" onClick={() => downloadInterview(a.id).catch((e) => setError(e.message))} className="text-xs font-semibold underline">Add to calendar</button>
                      </div>
                    </div>
                  )}
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer font-medium text-gray-600 hover:text-gray-900">{a.myNote || a.followUpOn ? `My notes${a.followUpOn ? ` · follow up ${a.followUpOn}` : ''}` : 'Add a note or follow-up reminder'}</summary>
                    <form className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto_auto]" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const str = (k: string) => { const v = f.get(k); return typeof v === 'string' ? v : ''; }; saveMyNote(a.id, str('note'), str('followUpOn')); }}>
                      <input name="note" defaultValue={a.myNote ?? ''} maxLength={2000} placeholder="e.g. Spoke to HR on Tuesday" className="rounded-lg border-2 border-gray-200 px-3 py-1.5" aria-label="My note" />
                      <input name="followUpOn" type="date" defaultValue={a.followUpOn ?? ''} className="rounded-lg border-2 border-gray-200 px-3 py-1.5" aria-label="Remind me on" />
                      <button type="submit" className="rounded-lg bg-gray-900 px-3 py-1.5 font-semibold text-white">Save</button>
                    </form>
                    <p className="mt-1 text-xs text-gray-500">Only you see this. We remind you on the follow-up date.</p>
                  </details>
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'received' && (
          received === null ? (
            <div className="flex justify-center py-16 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
          ) : !received.length ? (
            <div className="mt-6 rounded-2xl bg-white p-10 text-center shadow-xs ring-1 ring-gray-100">
              <p className="font-semibold text-gray-900">No applicants yet</p>
              <p className="mt-1 text-sm text-gray-500">When people apply to your job ads, they appear here with their profile and CV.</p>
              <Link href="/sell/new" className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Post a job</Link>
            </div>
          ) : (
            <>
              {jobs.length > 1 && (
                <label className="mt-5 flex max-w-sm flex-col text-sm font-medium text-gray-700">
                  Job
                  <select value={job ?? ''} onChange={(e) => setJob(Number(e.target.value) || null)} className="mt-1 rounded-lg border-2 border-gray-200 px-3 py-2 text-sm">
                    <option value="">All jobs</option>
                    {jobs.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
                  </select>
                </label>
              )}
              <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Hiring stage">
                {STAGES.map(([key, label]) => (
                  <button key={key} type="button" role="tab" aria-selected={stage === key} onClick={() => { setStage(key); setPicked(new Set()); }}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition ${stage === key ? 'bg-gray-900 text-white ring-gray-900' : 'bg-white text-gray-700 ring-gray-200 hover:ring-gray-400'}`}>
                    {label} <span className={stage === key ? 'text-gray-300' : 'text-gray-400'}>{stageCount(key)}</span>
                  </button>
                ))}
              </div>
              {ai && rankJob && (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-violet-50 px-4 py-3 text-sm ring-1 ring-violet-200">
                  <button type="button" disabled={ranking} onClick={rank} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
                    {ranking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />} Suggest best fit with AI
                  </button>
                  {forJob.some((r) => r.aiScore != null) && (
                    <label className="flex items-center gap-2 text-violet-900"><input type="checkbox" checked={bestFirst} onChange={(e) => setBestFirst(e.target.checked)} className="h-4 w-4 rounded" /> Best fit first</label>
                  )}
                  <span className="text-xs text-violet-800">Compares skills, experience and answers with your ad. Names are not used. You decide.</span>
                </div>
              )}
              {ai && !rankJob && jobs.length > 1 && <p className="mt-3 text-xs text-gray-500">Choose one job above to get AI suggestions on best fit.</p>}
              {picked.size > 0 && (
                <div className="sticky top-2 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm text-white shadow-lg">
                  <span className="font-semibold">{picked.size} selected</span>
                  <button type="button" onClick={() => setBulk('shortlisted')} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold hover:bg-emerald-500">Shortlist</button>
                  <button type="button" onClick={() => { setBulkMsg(REJECT_TEMPLATE); setBulk('rejected'); }} className="rounded-lg bg-white/10 px-3 py-1.5 font-semibold hover:bg-white/20">Not suitable</button>
                  <button type="button" onClick={() => setPicked(new Set())} className="ml-auto text-gray-300 hover:text-white">Clear</button>
                </div>
              )}
              {bulk && (
                <div role="dialog" aria-modal="true" aria-labelledby="bulk-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                  <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                    <h2 id="bulk-title" className="text-lg font-bold text-gray-900">{bulk === 'rejected' ? `Tell ${picked.size} applicant${picked.size === 1 ? '' : 's'} they were not selected?` : `Shortlist ${picked.size} applicant${picked.size === 1 ? '' : 's'}?`}</h2>
                    <p className="mt-1 text-sm text-gray-600">Each applicant gets a notification.</p>
                    {bulk === 'rejected' && (
                      <label className="mt-4 block text-sm font-medium text-gray-800">
                        Message (optional)
                        <textarea value={bulkMsg} onChange={(e) => setBulkMsg(e.target.value.slice(0, 500))} rows={4} className="mt-1.5 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm outline-hidden focus:border-blue-500" />
                      </label>
                    )}
                    <div className="mt-5 flex justify-end gap-2">
                      <button type="button" onClick={() => setBulk(null)} className="rounded-xl px-4 py-2.5 font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
                      <button type="button" disabled={bulkBusy} onClick={runBulk} className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 font-semibold text-white hover:bg-gray-800 disabled:opacity-60">
                        {bulkBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Confirm
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {inviting && (
                <div role="dialog" aria-modal="true" aria-labelledby="invite-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                  <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                    <h2 id="invite-title" className="text-lg font-bold text-gray-900">Interview with {inviting.profile?.fullName ?? 'the applicant'}</h2>
                    <p className="mt-1 text-sm text-gray-600">They get a notification with the time and place, and can confirm or ask for another time.</p>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <label className="text-sm font-medium text-gray-800">Date<input type="date" value={invite.date} onChange={(e) => setInvite((v) => ({ ...v, date: e.target.value }))} className="mt-1 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm" /></label>
                      <label className="text-sm font-medium text-gray-800">Time (UAE)<input type="time" value={invite.time} onChange={(e) => setInvite((v) => ({ ...v, time: e.target.value }))} className="mt-1 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm" /></label>
                    </div>
                    <label className="mt-3 block text-sm font-medium text-gray-800">Where<input value={invite.place} maxLength={200} placeholder="Office address, or Phone / Video call" onChange={(e) => setInvite((v) => ({ ...v, place: e.target.value }))} className="mt-1 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm" /></label>
                    <label className="mt-3 block text-sm font-medium text-gray-800">Note (optional)<textarea value={invite.note} maxLength={500} rows={2} placeholder="e.g. Ask for Sara at reception. Bring your Emirates ID." onChange={(e) => setInvite((v) => ({ ...v, note: e.target.value }))} className="mt-1 w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-sm" /></label>
                    <div className="mt-5 flex justify-end gap-2">
                      <button type="button" onClick={() => setInviting(null)} className="rounded-xl px-4 py-2.5 font-semibold text-gray-600 hover:bg-gray-100">Cancel</button>
                      <button type="button" disabled={inviteBusy || !invite.date || !invite.place.trim()} onClick={sendInvite} className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
                        {inviteBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Send invitation
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {!shownReceived.length && <p className="mt-6 rounded-2xl bg-white p-8 text-center text-sm text-gray-500 ring-1 ring-gray-100">No applicants at this stage.</p>}
              <ul className="mt-5 space-y-4">
                {shownReceived.map((a) => {
                  const p = a.profile ?? {};
                  return (
                    <li key={a.id} className={`rounded-2xl bg-white p-5 shadow-xs ring-1 ${picked.has(a.id) ? 'ring-2 ring-blue-500' : 'ring-gray-100'}`}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 gap-3">
                          <input type="checkbox" checked={picked.has(a.id)} aria-label={`Select ${p.fullName ?? 'applicant'}`}
                            onChange={(e) => setPicked((cur) => { const n = new Set(cur); if (e.target.checked) n.add(a.id); else n.delete(a.id); return n; })}
                            className="mt-1.5 h-4 w-4 shrink-0 rounded border-gray-300" />
                        <div className="min-w-0">
                          <p className="text-lg font-semibold text-gray-900">{p.fullName ?? 'Applicant'}</p>
                          {p.headline && <p className="text-sm text-gray-700">{p.headline}</p>}
                          <p className="mt-1 text-sm text-gray-500">
                            {[
                              emirateName(p.emirate),
                              p.experienceYears != null && `${p.experienceYears} yr${p.experienceYears === 1 ? '' : 's'} experience`,
                              p.visaStatus && VISA_STATUSES[p.visaStatus],
                              `applied ${timeAgo(a.appliedAt).replace(/^Just now$/, 'just now')}`,
                            ].filter(Boolean).join(' · ')}
                          </p>
                          {a.job && <p className="mt-1 text-xs text-gray-500">For: <Link href={`/listings/${a.job.id}`} className="font-medium text-blue-600 hover:underline">{a.job.title}</Link></p>}
                        </div>
                        </div>
                        <label className="flex shrink-0 items-center gap-2 text-sm text-gray-600">
                          <span className="sr-only">Stage</span>
                          <select value={a.status === 'submitted' ? 'viewed' : a.status} disabled={busy === a.id} onChange={(e) => { if (e.target.value === 'interview') { setInvite({ date: '', time: '10:00', place: '', note: '' }); setInviting(a); } else decide(a.id, e.target.value); }} className="rounded-lg border-2 border-gray-200 px-2.5 py-1.5 text-sm font-semibold">
                            <option value="viewed">New</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="interview">Interview</option>
                            <option value="offer">Offer</option>
                            <option value="rejected">Not selected</option>
                          </select>
                        </label>
                      </div>
                      {a.interview && (
                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900">
                          <span className="font-semibold">Interview: {interviewWhen(a.interview.at)}</span>
                          <span>{a.interview.place}</span>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${a.interview.reply === 'confirmed' ? 'bg-emerald-100 text-emerald-800' : a.interview.reply === 'reschedule' ? 'bg-amber-100 text-amber-800' : 'bg-white text-violet-700'}`}>
                            {a.interview.reply === 'confirmed' ? 'Confirmed' : a.interview.reply === 'reschedule' ? 'Asked for another time' : 'Waiting for reply'}
                          </span>
                          <button type="button" onClick={() => downloadInterview(a.id).catch((e) => setError(e.message))} className="text-xs font-semibold underline">Add to calendar</button>
                          <button type="button" onClick={() => { setInvite({ date: a.interview!.at.slice(0, 10), time: '10:00', place: a.interview!.place ?? '', note: a.interview!.note ?? '' }); setInviting(a); }} className="text-xs font-semibold underline">Change</button>
                        </div>
                      )}
                      {a.aiScore != null && (
                        <p className="mt-3 flex items-start gap-2 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900">
                          <span className="shrink-0 rounded-full bg-violet-600 px-2 py-0.5 text-xs font-bold text-white">{a.aiScore}% fit</span>
                          <span>{a.aiReason} <span className="text-xs text-violet-700">(AI suggestion)</span></span>
                        </p>
                      )}
                      {!!a.answers?.length && (
                        <dl className="mt-3 space-y-1 rounded-lg bg-sky-50 px-3 py-2 text-sm">
                          {a.answers.map((x) => (
                            <div key={x.q}><dt className="font-medium text-sky-900">{x.q}</dt><dd className="text-gray-800">{x.a}</dd></div>
                          ))}
                        </dl>
                      )}
                      {p.skills && <p className="mt-3 text-sm text-gray-700"><span className="font-medium">Skills:</span> {p.skills}</p>}
                      {p.summary && <p className="mt-2 line-clamp-5 whitespace-pre-line text-sm text-gray-700">{p.summary}</p>}
                      {a.coverNote && (
                        <blockquote className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm italic text-gray-700">&ldquo;{a.coverNote}&rdquo;</blockquote>
                      )}
                      <label className="mt-3 block">
                        <span className="text-xs font-medium text-gray-500">Private note (only you see this)</span>
                        <textarea defaultValue={a.note ?? ''} rows={2} maxLength={2000} placeholder="e.g. Good English, call after 5pm"
                          onBlur={(e) => e.target.value !== (a.note ?? '') && saveNote(a.id, e.target.value)}
                          className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-hidden focus:border-blue-500" />
                      </label>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {a.cv && (
                          <button type="button" onClick={() => downloadCv(a.cv!.id, a.cv!.fileName).catch(() => setError('Could not download the CV.'))} className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-sm font-semibold text-white hover:bg-gray-800">
                            <Download className="h-4 w-4" aria-hidden="true" /> CV ({kb(a.cv.sizeBytes)})
                          </button>
                        )}
                        {a.job && (
                          <Link href={`/messages/${a.applicantId}?listing=${a.job.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                            <MessageCircle className="h-4 w-4" aria-hidden="true" /> Message
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )
        )}
      </section>
    </>
  );
}

export default function ApplicationsPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <Suspense>
        <Applications />
      </Suspense>
      <Footer />
    </main>
  );
}
