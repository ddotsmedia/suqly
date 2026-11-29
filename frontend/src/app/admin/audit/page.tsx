'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { when } from '@/lib/admin/format';
import { AdminLink, Card, Empty, ErrorNote, Loading, PageHeader, Pager, Select } from '@/components/admin-panel/ui';

type Row = { id: number; userId: string | null; action: string; tableName: string; recordId: string; oldValues: unknown; newValues: unknown; timestamp: string; actor: { id: number; displayName: string | null; email: string } | null };

const ACTIONS: Record<string, string> = {
  'user.role': 'Changed role',
  'user.role.cli': 'Changed role (server script)',
  'listing.status': 'Changed ad status',
  'report.keep': 'Report: kept ad live',
  'report.remove': 'Report: put ad on hold',
  'review.delete': 'Deleted review',
};

const target = (r: Row) =>
  r.tableName === 'users' ? <AdminLink href={`/users/${r.recordId}`} className="text-indigo-600 hover:underline">User #{r.recordId}</AdminLink>
    : r.tableName === 'listings' && !Number(r.recordId) ? <span>Several ads</span>
    : r.tableName === 'listings' ? <AdminLink href={`/listings?q=${r.recordId}`} className="text-indigo-600 hover:underline">Ad #{r.recordId}</AdminLink>
      : <span>{r.tableName} #{r.recordId}</span>;

function Change({ before, after }: { before: unknown; after: unknown }) {
  const fmt = (v: unknown) => (v && typeof v === 'object' ? Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== null && x !== '').map(([k, x]) => `${k}: ${String(x)}`).join(', ') : '');
  const b = fmt(before);
  const a = fmt(after);
  return (
    <span className="text-xs text-slate-600">
      {b && <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">{b}</span>}
      {b && a && <span className="mx-1 text-slate-400">→</span>}
      {a && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">{a}</span>}
    </span>
  );
}

export default function AuditPage() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['admin', 'audit', action, page],
    queryFn: () => adminFetch<Paged<Row>>(`/admin/audit${qs({ action, page, limit: 30 })}`),
    placeholderData: (prev) => prev,
  });
  const rows = list.data?.data ?? [];

  return (
    <>
      <PageHeader title="Audit log" description="Every change made from this panel: who, what, when, and the before and after." />
      <div className="mb-4">
        <Select label="Action" value={action} onChange={(v) => { setAction(v); setPage(1); }} options={[['', 'All actions'], ...Object.entries(ACTIONS)]} />
      </div>
      <Card className="overflow-hidden">
        <div className="-m-5">
          {list.isLoading && <Loading />}
          {list.error && <ErrorNote error={list.error} />}
          {list.data && !rows.length && <Empty title="Nothing recorded yet" />}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">When</th>
                    <th className="px-4 py-3">Who</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">On</th>
                    <th className="px-4 py-3">Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">{when(r.timestamp)}</td>
                      <td className="px-4 py-3 text-slate-700">{r.actor ? r.actor.displayName || r.actor.email : r.userId ? `User #${r.userId}` : 'Server'}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{ACTIONS[r.action] ?? r.action}</td>
                      <td className="whitespace-nowrap px-4 py-3">{target(r)}</td>
                      <td className="px-4 py-3"><Change before={r.oldValues} after={r.newValues} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />}
        </div>
      </Card>
    </>
  );
}
