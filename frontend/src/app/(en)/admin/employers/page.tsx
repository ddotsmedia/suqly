'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, FileText, XCircle } from 'lucide-react';
import { adminFetch, adminOpenFile } from '@/lib/admin/api';
import { SITE_URL as SITE } from '@/lib/site';
import { ago, label } from '@/lib/admin/format';
import { AdminLink, Badge, Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Toast } from '@/components/admin-panel/ui';

type Row = {
  id: number; userId: number; slug: string; companyName: string; licenceNumber: string; emirate: string | null; website: string | null; about: string | null;
  status: 'pending' | 'approved' | 'rejected'; reviewNote: string | null; licenceFileName: string | null; updatedAt: string;
  user: { id: number; name: string | null; email: string; phone: string | null } | null;
};

export default function EmployersPage() {
  const client = useQueryClient();
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [rejecting, setRejecting] = useState<Row | null>(null);
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  const q = useQuery({ queryKey: ['admin', 'employers', status], queryFn: () => adminFetch<{ data: Row[] }>(`/admin/employers?status=${status}`).then((r) => r.data) });

  const review = useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: 'approve' | 'reject' }) =>
      adminFetch(`/admin/employers/${id}/${decision}`, { method: 'POST', body: JSON.stringify({ note }) }),
    onSuccess: (_r, v) => {
      setToast({ m: v.decision === 'approve' ? 'Company verified. The employer was told.' : 'Not approved. The employer was told why.' });
      setRejecting(null);
      setNote('');
      client.invalidateQueries({ queryKey: ['admin', 'employers'] });
    },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  const rows = q.data ?? [];
  return (
    <>
      <PageHeader title="Employers" description="Check each company's UAE trade licence. Approving shows a &quot;Verified employer&quot; badge on its job ads and opens its company page." />
      <div className="mb-4 inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200" role="tablist" aria-label="Status">
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <button key={s} type="button" role="tab" aria-selected={status === s} onClick={() => setStatus(s)} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${status === s ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
            {s === 'pending' ? 'To check' : s === 'approved' ? 'Verified' : 'Not approved'}
          </button>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="-m-5">
          {q.isLoading && <Loading />}
          {q.error && <ErrorNote error={q.error} />}
          {q.data && !rows.length && <Empty title={status === 'pending' ? 'Nothing to check' : 'Nothing here yet'} />}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr><th className="px-4 py-3">Company</th><th className="px-4 py-3">Licence</th><th className="px-4 py-3">Account</th><th className="px-4 py-3">Updated</th><th className="px-4 py-3 text-right">Decision</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.id} className="align-top hover:bg-slate-50/60">
                      <td className="max-w-xs px-4 py-4">
                        <p className="font-medium text-slate-900">{r.companyName}</p>
                        <p className="text-xs text-slate-500">{[r.emirate && label(r.emirate), r.website].filter(Boolean).join(' · ')}</p>
                        {r.about && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{r.about}</p>}
                        {r.status === 'approved' && <a href={`${SITE}/companies/${r.slug}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline">Company page <ExternalLink className="h-3 w-3" /></a>}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-mono text-slate-800">{r.licenceNumber}</p>
                        {r.licenceFileName && (
                          <button type="button" onClick={() => adminOpenFile(`/admin/employers/${r.id}/licence`).catch((e) => setToast({ m: (e as Error).message, tone: 'error' }))} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
                            <FileText className="h-3.5 w-3.5" /> View licence
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {r.user ? <><AdminLink href={`/users/${r.user.id}`} className="font-medium text-indigo-600 hover:underline">{r.user.name || r.user.email}</AdminLink><span className="block text-xs text-slate-500">{[r.user.email, r.user.phone].filter(Boolean).join(' · ')}</span>{(r.user as { sellerType?: string }).sellerType === 'business' && <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Business seller: rejecting pauses their ads</span>}</> : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-500">{ago(r.updatedAt)}</td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          {r.status !== 'approved' && <Btn size="sm" tone="success" busy={review.isPending} onClick={() => review.mutate({ id: r.id, decision: 'approve' })}><CheckCircle2 className="h-4 w-4" /> Verify</Btn>}
                          {r.status !== 'rejected' && <Btn size="sm" tone="danger" onClick={() => { setNote(''); setRejecting(r); }}><XCircle className="h-4 w-4" /> {r.status === 'approved' ? 'Remove badge' : 'Reject'}</Btn>}
                        </div>
                        {r.reviewNote && <p className="mt-1 max-w-[14rem] text-left text-xs text-slate-500"><Badge value="rejected" text="Note" /> {r.reviewNote}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
      <Dialog open={!!rejecting} title={`Not approve ${rejecting?.companyName ?? ''}?`} onClose={() => setRejecting(null)}>
        <p className="text-sm text-slate-600">The employer sees this reason and can upload a new licence.</p>
        <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} rows={3} placeholder="e.g. The licence has expired, or the name does not match." className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <div className="mt-4 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setRejecting(null)}>Cancel</Btn>
          <Btn tone="danger" busy={review.isPending} disabled={note.trim().length < 3} onClick={() => rejecting && review.mutate({ id: rejecting.id, decision: 'reject' })}>Send</Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
