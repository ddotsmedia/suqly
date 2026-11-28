'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, Download, Inbox, Loader2, MessageCircle, Send, UserRound } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { EMIRATES, timeAgo } from '@/lib/site';
import { APPLICATION_STATUS, downloadCv, kb, VISA_STATUSES } from '@/lib/jobs';

type Sent = {
  id: number; status: string; appliedAt: string; coverNote: string | null;
  job: { id: number; title: string; company: string | null; emirate: string; open: boolean } | null;
};
type Received = {
  id: number; status: string; appliedAt: string; coverNote: string | null; applicantId: number;
  profile: { fullName?: string; headline?: string | null; emirate?: string | null; experienceYears?: number | null; visaStatus?: string | null; skills?: string | null; summary?: string | null };
  cv: { id: number; fileName: string; sizeBytes: number } | null;
  job: { id: number; title: string; open: boolean } | null;
};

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
  const shownReceived = (received ?? []).filter((r) => !job || r.job?.id === job);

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

  async function decide(id: number, status: 'shortlisted' | 'rejected') {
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
      <section className="bg-linear-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white">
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
                <li key={a.id} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100 sm:flex-row sm:items-center sm:justify-between">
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
              <ul className="mt-5 space-y-4">
                {shownReceived.map((a) => {
                  const p = a.profile ?? {};
                  return (
                    <li key={a.id} className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
                        <Status status={a.status} />
                      </div>
                      {p.skills && <p className="mt-3 text-sm text-gray-700"><span className="font-medium">Skills:</span> {p.skills}</p>}
                      {p.summary && <p className="mt-2 line-clamp-5 whitespace-pre-line text-sm text-gray-700">{p.summary}</p>}
                      {a.coverNote && (
                        <blockquote className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm italic text-gray-700">&ldquo;{a.coverNote}&rdquo;</blockquote>
                      )}
                      <div className="mt-4 flex flex-wrap items-center gap-2">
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
                        {a.status !== 'shortlisted' && (
                          <button type="button" disabled={busy === a.id} onClick={() => decide(a.id, 'shortlisted')} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">Shortlist</button>
                        )}
                        {a.status !== 'rejected' && (
                          <button type="button" disabled={busy === a.id} onClick={() => decide(a.id, 'rejected')} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50">Not suitable</button>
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
