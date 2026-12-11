'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, RotateCcw, ShieldX } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { ago, label, money, when } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Badge, Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Pager, Toast } from '@/components/admin-panel/ui';

type Appeal = {
  id: number; listingId: number; reason: string | null; flaggedAt: string; reviewedAt: string | null; rejectionReason: string | null;
  appealStatus: string; appealReason: string | null; appealAt: string | null; appealDecisionNote: string | null; appealDecidedAt: string | null;
  listing: { id: number; title: string; status: string; price: string; currency: string; category: string; user?: { id: number; displayName: string | null; email: string } } | null;
};
type Decision = { appeal: Appeal; decision: 'upheld' | 'overturned' } | null;
const TABS = [['pending', 'Waiting'], ['overturned', 'Ad restored'], ['upheld', 'Kept on hold']] as const;

export default function AppealsPage() {
  const client = useQueryClient();
  const [status, setStatus] = useState<(typeof TABS)[number][0]>('pending');
  const [page, setPage] = useState(1);
  const [decision, setDecision] = useState<Decision>(null);
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  const q = useQuery({
    queryKey: ['admin', 'appeals', status, page],
    queryFn: () => adminFetch<Paged<Appeal>>(`/admin/appeals${qs({ status, page, limit: 20 })}`),
    placeholderData: (prev) => prev,
  });

  const decide = useMutation({
    mutationFn: (d: NonNullable<Decision>) => adminFetch(`/admin/appeals/${d.appeal.id}/decide`, { method: 'POST', body: JSON.stringify({ decision: d.decision, note }) }),
    onSuccess: (_, d) => {
      setToast({ m: d.decision === 'overturned' ? 'Appeal accepted. The ad is live again and the seller has been told.' : 'Appeal declined. The seller has been told why.' });
      setDecision(null);
      setNote('');
      client.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  const rows = q.data?.data ?? [];
  const needsNote = decision?.decision === 'upheld';

  return (
    <>
      <PageHeader title="Appeals" description="Sellers asking for an ad that was put on hold to be restored. Oldest first." />
      <div className="mb-4 inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200" role="tablist" aria-label="Appeal status">
        {TABS.map(([s, text]) => (
          <button key={s} type="button" role="tab" aria-selected={status === s} onClick={() => { setStatus(s); setPage(1); }} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${status === s ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
            {text}
          </button>
        ))}
      </div>

      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && !rows.length && <Card><Empty title={status === 'pending' ? 'No appeals waiting' : 'Nothing here yet'}>{status === 'pending' ? 'When a seller appeals a hold, it shows up here.' : undefined}</Empty></Card>}

      <div className="space-y-4">
        {rows.map((a) => (
          <Card key={a.id}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  {a.listing ? (
                    <a href={`${SITE_URL}/listings/${a.listing.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:underline">
                      {a.listing.title} <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    </a>
                  ) : <span className="font-semibold text-slate-400">Ad #{a.listingId} (deleted)</span>}
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    #{a.listingId}
                    {a.listing && <> · {label(a.listing.category)} · {money(a.listing.price, a.listing.currency)} · <Badge value={a.listing.status} /></>}
                    {a.listing?.user && <> · Seller <AdminLink href={`/users/${a.listing.user.id}`} className="text-indigo-600 hover:underline">{a.listing.user.displayName || a.listing.user.email}</AdminLink></>}
                  </p>
                </div>
                <dl className="grid gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs font-medium text-slate-500">Reported for · {ago(a.flaggedAt)}</dt>
                    <dd className="mt-1 text-slate-800">{a.reason || '—'}</dd>
                  </div>
                  <div className="rounded-xl bg-rose-50 p-3">
                    <dt className="text-xs font-medium text-rose-700">Why it was put on hold</dt>
                    <dd className="mt-1 text-slate-800">{a.rejectionReason || '—'}</dd>
                  </div>
                  <div className="rounded-xl bg-indigo-50 p-3">
                    <dt className="text-xs font-medium text-indigo-700">Seller&apos;s appeal · {ago(a.appealAt)}</dt>
                    <dd className="mt-1 whitespace-pre-line text-slate-800">{a.appealReason || '—'}</dd>
                  </div>
                </dl>
                {a.appealStatus !== 'pending' && (
                  <p className="text-xs text-slate-500">
                    Decided {when(a.appealDecidedAt)}{a.appealDecisionNote ? ` · “${a.appealDecisionNote}”` : ''}
                  </p>
                )}
              </div>
              {a.appealStatus === 'pending' ? (
                <div className="flex shrink-0 gap-2 lg:flex-col">
                  <Btn tone="success" onClick={() => setDecision({ appeal: a, decision: 'overturned' })}><RotateCcw className="h-4 w-4" /> Restore ad</Btn>
                  <Btn tone="danger" onClick={() => setDecision({ appeal: a, decision: 'upheld' })}><ShieldX className="h-4 w-4" /> Keep on hold</Btn>
                </div>
              ) : (
                <Badge value={a.appealStatus === 'overturned' ? 'approved' : 'rejected'} text={a.appealStatus === 'overturned' ? 'Ad restored' : 'Kept on hold'} />
              )}
            </div>
          </Card>
        ))}
      </div>
      {q.data && q.data.total > 20 && <div className="mt-4 rounded-2xl bg-white ring-1 ring-slate-200/70"><Pager page={q.data.page} pages={q.data.pages} total={q.data.total} onPage={setPage} /></div>}

      <Dialog open={!!decision} title={decision?.decision === 'overturned' ? 'Restore this ad?' : 'Keep the ad on hold?'} onClose={() => setDecision(null)}>
        <p className="text-sm text-slate-600">
          {decision?.decision === 'overturned'
            ? 'The ad goes live again and the seller is notified.'
            : 'The ad stays off the site. The seller sees your note, so explain what they need to change.'}
        </p>
        <label className="mt-4 block">
          <span className="text-sm font-medium text-slate-700">Note to the seller {!needsNote && <span className="font-normal text-slate-400">(optional)</span>}</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 500))} rows={3} placeholder={needsNote ? 'e.g. The photos still show a prohibited item.' : 'e.g. Thanks, the price is now correct.'} className="mt-1.5 w-full rounded-lg border-0 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500" />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setDecision(null)}>Cancel</Btn>
          <Btn tone={decision?.decision === 'overturned' ? 'success' : 'danger'} busy={decide.isPending} disabled={needsNote && note.trim().length < 5} onClick={() => decision && decide.mutate(decision)}>
            {decision?.decision === 'overturned' ? 'Restore ad' : 'Keep on hold'}
          </Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
