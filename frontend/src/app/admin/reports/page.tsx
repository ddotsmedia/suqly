'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, ShieldX, Trash2 } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { SITE_URL as SITE } from '@/lib/site';
import { ago, label, money } from '@/lib/admin/format';
import { AdminLink, Badge, Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Pager, Toast } from '@/components/admin-panel/ui';

type Report = {
  id: number; listingId: number; reason: string | null; status: string; flaggedAt: string; reviewedAt: string | null; rejectionReason: string | null; appealStatus: string | null;
  listing: { id: number; title: string; status: string; price: string; currency: string; category: string; user?: { id: number; displayName: string | null; email: string } } | null;
  flaggedByUser: { id: number; displayName: string | null; email: string; phone?: string | null } | null;
};
type Pending = { ids: number[]; action: 'keep' | 'remove' | 'delete' } | null;


export default function ReportsPage() {
  const client = useQueryClient();
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [source, setSource] = useState<'' | 'user' | 'auto'>('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number[]>([]);
  const [pending, setPending] = useState<Pending>(null);
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  const q = useQuery({
    queryKey: ['admin', 'reports', status, source, page],
    queryFn: () => adminFetch<Paged<Report>>(`/admin/reports${qs({ status, source: source || undefined, page, limit: 20 })}`),
    placeholderData: (prev) => prev,
  });

  const resolve = useMutation({
    mutationFn: ({ ids, action }: { ids: number[]; action: string }) =>
      ids.length === 1
        ? adminFetch(`/admin/reports/${ids[0]}/resolve`, { method: 'POST', body: JSON.stringify({ action, reason }) }).then(() => ({ done: ids, failed: [] as unknown[] }))
        : adminFetch<{ data: { done: number[]; failed: unknown[] } }>('/admin/reports/resolve', { method: 'POST', body: JSON.stringify({ ids, action, reason }) }).then((r) => r.data),
    onSuccess: (r, v) => {
      setToast({ m: `${r.done.length} report${r.done.length === 1 ? '' : 's'} ${v.action === 'keep' ? 'closed, ad kept live' : 'closed, ad put on hold'}${r.failed.length ? ` · ${r.failed.length} failed` : ''}` });
      setSelected([]);
      setPending(null);
      setReason('');
      client.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  const me = useQuery({ queryKey: ['admin', 'me'], queryFn: () => adminFetch<{ data: { id: number; role: string } }>('/admin/me').then((r) => r.data) });
  const isAdmin = me.data?.role === 'admin';

  // Delete one ad per selected report (several reports on the same ad delete it once).
  const del = useMutation({
    mutationFn: async (ids: number[]) => {
      const seen = new Set<number>();
      const picks = ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is Report => !!r && !seen.has(r.listingId) && !!seen.add(r.listingId));
      let done = 0;
      const failed: string[] = [];
      for (const r of picks) {
        try {
          await adminFetch(`/admin/reports/${r.id}/delete-ad`, { method: 'POST', body: JSON.stringify({ reason }) });
          done++;
        } catch (e) {
          failed.push((e as Error).message);
        }
      }
      return { done, failed };
    },
    onSuccess: (r) => {
      setToast({ m: `${r.done} ad${r.done === 1 ? '' : 's'} deleted${r.failed.length ? ` · ${r.failed.length} failed: ${r.failed[0]}` : ''}`, tone: r.failed.length && !r.done ? 'error' : undefined });
      setSelected([]);
      setPending(null);
      setReason('');
      client.invalidateQueries({ queryKey: ['admin'] });
    },
  });

  const rows = q.data?.data ?? [];
  const allChecked = rows.length > 0 && rows.every((r) => selected.includes(r.id));

  return (
    <>
      <PageHeader title="Reports" description="Ads reported by users or flagged by the automatic check. Keep the ad live, or put it on hold (the owner is told and can appeal)." />
      <div className="mb-4 inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200" role="tablist" aria-label="Report status">
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <button key={s} type="button" role="tab" aria-selected={status === s} onClick={() => { setStatus(s); setPage(1); setSelected([]); }} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${status === s ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
            {s === 'pending' ? 'Open' : s === 'approved' ? 'Kept live' : 'Put on hold'}
          </button>
        ))}
      </div>
      <div className="mb-4 ml-0 inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200 sm:ml-3" role="tablist" aria-label="Reported by">
        {([['', 'Everyone'], ['user', 'Reported by people'], ['auto', 'Automatic check']] as const).map(([v, l]) => (
          <button key={v || 'all'} type="button" role="tab" aria-selected={source === v} onClick={() => { setSource(v); setPage(1); setSelected([]); }} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${source === v ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
            {l}
          </button>
        ))}
      </div>

      {status === 'pending' && selected.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-indigo-50 px-4 py-3 ring-1 ring-indigo-200">
          <span className="text-sm font-semibold text-indigo-900">{selected.length} selected</span>
          <Btn size="sm" tone="success" onClick={() => setPending({ ids: selected, action: 'keep' })}><CheckCircle2 className="h-4 w-4" /> Keep live</Btn>
          <Btn size="sm" tone="danger" onClick={() => setPending({ ids: selected, action: 'remove' })}><ShieldX className="h-4 w-4" /> Put on hold</Btn>
          {isAdmin && <Btn size="sm" tone="danger" onClick={() => setPending({ ids: selected, action: 'delete' })}><Trash2 className="h-4 w-4" /> Delete ads</Btn>}
          <Btn size="sm" tone="ghost" onClick={() => setSelected([])}>Clear</Btn>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="-m-5">
          {q.isLoading && <Loading />}
          {q.error && <ErrorNote error={q.error} />}
          {q.data && !rows.length && <Empty title={status === 'pending' ? 'No open reports' : 'Nothing here yet'}>{status === 'pending' ? 'The queue is clear.' : undefined}</Empty>}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    {status === 'pending' && (
                      <th className="w-10 px-4 py-3">
                        <input type="checkbox" aria-label="Select all" checked={allChecked} onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])} className="h-4 w-4 rounded" />
                      </th>
                    )}
                    <th className="px-4 py-3">Ad</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Reported by</th>
                    <th className="px-4 py-3">When</th>
                    <th className="px-4 py-3 text-right">{status === 'pending' ? 'Decision' : 'Outcome'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.id} className="align-top hover:bg-slate-50/60">
                      {status === 'pending' && (
                        <td className="px-4 py-4">
                          <input type="checkbox" aria-label={`Select report ${r.id}`} checked={selected.includes(r.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, r.id] : s.filter((x) => x !== r.id)))} className="h-4 w-4 rounded" />
                        </td>
                      )}
                      <td className="max-w-xs px-4 py-4">
                        {r.listing ? (
                          <>
                            <a href={`${SITE}/listings/${r.listing.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-slate-900 hover:underline">
                              {r.listing.title} <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden="true" />
                            </a>
                            <p className="mt-0.5 text-xs text-slate-500">
                              #{r.listing.id} · {label(r.listing.category)} · {money(r.listing.price, r.listing.currency)} · <Badge value={r.listing.status} />
                            </p>
                            {r.listing.user && <p className="mt-1 text-xs text-slate-500">Seller: <AdminLink href={`/users/${r.listing.user.id}`} className="text-indigo-600 hover:underline">{r.listing.user.displayName || r.listing.user.email}</AdminLink></p>}
                          </>
                        ) : (
                          <span className="text-slate-400">Ad #{r.listingId} (deleted)</span>
                        )}
                      </td>
                      <td className="max-w-xs px-4 py-4 text-slate-700">{r.reason || <span className="text-slate-400">No reason given</span>}</td>
                      <td className="px-4 py-4 text-slate-600">
                        {r.flaggedByUser ? (
                          <>
                            <AdminLink href={`/users/${r.flaggedByUser.id}`} className="font-medium text-indigo-600 hover:underline">{r.flaggedByUser.displayName || r.flaggedByUser.email}</AdminLink>
                            <span className="block text-xs text-slate-500">{[r.flaggedByUser.email, r.flaggedByUser.phone].filter(Boolean).join(' · ')}</span>
                          </>
                        ) : (
                          <span title="Raised by Suqly's automatic check (price, banned words or suspicious patterns), not by a person" className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Automatic check</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-500">{ago(r.flaggedAt)}</td>
                      <td className="px-4 py-4 text-right">
                        {status === 'pending' ? (
                          <div className="flex justify-end gap-2">
                            <Btn size="sm" tone="success" onClick={() => setPending({ ids: [r.id], action: 'keep' })}>Keep</Btn>
                            <Btn size="sm" tone="danger" onClick={() => setPending({ ids: [r.id], action: 'remove' })}>Hold</Btn>
                            {isAdmin && r.listing && (
                              <Btn size="sm" tone="ghost" onClick={() => setPending({ ids: [r.id], action: 'delete' })} aria-label={`Delete ad #${r.listingId}`} title="Delete the ad permanently">
                                <Trash2 className="h-4 w-4 text-rose-600" />
                              </Btn>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500">
                            <Badge value={r.status} text={r.status === 'approved' ? 'Kept live' : 'On hold'} />
                            {r.rejectionReason && <p className="mt-1 max-w-[14rem] text-left">{r.rejectionReason}</p>}
                            {r.appealStatus && <p className="mt-1">Appeal: {label(r.appealStatus)}</p>}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {q.data && q.data.total > 0 && <Pager page={q.data.page} pages={q.data.pages} total={q.data.total} onPage={setPage} />}
        </div>
      </Card>

      <Dialog open={!!pending} title={pending?.action === 'keep' ? 'Keep the ad live?' : pending?.action === 'delete' ? `Delete ${pending.ids.length === 1 ? 'this ad' : 'these ads'} permanently?` : 'Put the ad on hold?'} onClose={() => setPending(null)}>
        <p className="text-sm text-slate-600">
          {pending?.action === 'delete'
            ? `Deletes ${pending.ids.length === 1 ? 'the ad' : 'the selected ads'} with photos, chats and reports. This can't be undone and the owner can't appeal. Use Hold if you're not sure.`
            : pending?.action === 'keep'
            ? `Closes ${pending?.ids.length === 1 ? 'this report' : `${pending?.ids.length} reports`}. The ad stays live and the reporter is thanked.`
            : `Takes ${pending?.ids.length === 1 ? 'the ad' : `${pending?.ids.length} ads`} off the site. The owner is told and can appeal.`}
        </p>
        {(pending?.action === 'remove' || pending?.action === 'delete') && (
          <label className="mt-4 block">
            <span className="text-sm font-medium text-slate-700">Reason shown to the owner</span>
            <textarea value={reason} onChange={(e) => setReason(e.target.value.slice(0, 500))} rows={3} placeholder="e.g. Prohibited item, misleading price, duplicate ad" className="mt-1.5 w-full rounded-lg border-0 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500" />
          </label>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setPending(null)}>Cancel</Btn>
          <Btn
            tone={pending?.action === 'keep' ? 'success' : 'danger'}
            busy={resolve.isPending || del.isPending}
            disabled={(pending?.action === 'remove' || pending?.action === 'delete') && reason.trim().length < 3}
            onClick={() => pending && (pending.action === 'delete' ? del.mutate(pending.ids) : resolve.mutate(pending))}
          >
            {pending?.action === 'keep' ? 'Keep live' : pending?.action === 'delete' ? 'Delete permanently' : 'Put on hold'}
          </Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
