'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, UserX } from 'lucide-react';
import { adminFetch, qs } from '@/lib/admin/api';
import { ago, nf } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Btn, Card, Empty, ErrorNote, Loading, PageHeader, Select, Toast } from '@/components/admin-panel/ui';

type Report = { id: number; reporterId: number; reporterName: string; reason: string; details: string | null; listingId: number | null; at: string };
type Person = { userId: number; name: string; username: string; role: string; count: number; reporters: number; lastAt: string; reasons: Record<string, number>; reports: Report[] };

const REASON: Record<string, string> = {
  scam: 'Scam / money up front',
  harassment: 'Abusive',
  fake: 'Fake item',
  no_show: 'No-show',
  spam: 'Spam',
  other: 'Other',
};

export default function UserReportsPage() {
  const client = useQueryClient();
  const [status, setStatus] = useState('open');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);
  const q = useQuery({
    queryKey: ['admin', 'user-reports', status],
    queryFn: () => adminFetch<{ data: Person[]; total: number }>(`/admin/user-reports${qs({ status })}`),
  });
  const reviewed = useMutation({
    mutationFn: (userId: number) => adminFetch(`/admin/user-reports/${userId}/reviewed`, { method: 'POST', body: '{}' }),
    onSuccess: () => {
      setToast({ m: 'Marked as reviewed.' });
      client.invalidateQueries({ queryKey: ['admin', 'user-reports'] });
      client.invalidateQueries({ queryKey: ['admin', 'counts'] });
    },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  const people = q.data?.data ?? [];
  return (
    <>
      <PageHeader
        title="Reported people"
        description="Users reported by others from chat. Several different reporters is a strong signal. Open the person to hide their ads, message them or delete the account."
        actions={<Select label="Show" value={status} onChange={setStatus} options={[['open', 'Not reviewed'], ['all', 'All, last 500']]} />}
      />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && !people.length && (
        <Card><Empty title="No reported people">Nobody has been reported from chat{status === 'open' ? ' since the last review' : ''}.</Empty></Card>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        {people.map((p) => (
          <section key={p.userId} className="min-w-0 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <AdminLink href={`/users/${p.userId}`} className="flex items-center gap-2 font-semibold text-slate-900 hover:underline">
                  <UserX className="h-4 w-4 shrink-0 text-rose-500" /> <span className="truncate">{p.name}</span>
                </AdminLink>
                <p className="text-xs text-slate-500">#{p.userId}{p.username ? ` · @${p.username}` : ''}{p.role ? ` · ${p.role}` : ''} · last report {ago(p.lastAt)}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${p.reporters >= 3 ? 'bg-rose-100 text-rose-700' : p.reporters === 2 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
                {nf.format(p.reporters)} reporter{p.reporters === 1 ? '' : 's'} · {nf.format(p.count)} report{p.count === 1 ? '' : 's'}
              </span>
            </header>
            <p className="mt-3 flex flex-wrap gap-1.5">
              {Object.entries(p.reasons).map(([k, n]) => (
                <span key={k} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{REASON[k] ?? k} × {n}</span>
              ))}
            </p>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {p.reports.map((r) => (
                <li key={r.id} className="py-2">
                  <p className="text-xs text-slate-500">
                    <AdminLink href={`/users/${r.reporterId}`} className="font-medium text-indigo-600 hover:underline">{r.reporterName}</AdminLink> · {REASON[r.reason] ?? r.reason} · {ago(r.at)}
                    {r.listingId && (
                      <> · <a href={`${SITE_URL}/listings/${r.listingId}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline">ad #{r.listingId}<ExternalLink className="h-3 w-3" /></a></>
                    )}
                  </p>
                  {r.details && <p className="mt-0.5 whitespace-pre-wrap break-words text-slate-700">{r.details}</p>}
                </li>
              ))}
            </ul>
            {status === 'open' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <AdminLink href={`/users/${p.userId}`} className="inline-flex items-center rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700">Open person</AdminLink>
                <Btn size="sm" busy={reviewed.isPending && reviewed.variables === p.userId} onClick={() => reviewed.mutate(p.userId)}><CheckCircle2 className="h-3.5 w-3.5" /> Mark reviewed</Btn>
              </div>
            )}
          </section>
        ))}
      </div>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
