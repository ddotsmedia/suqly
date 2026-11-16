'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, CircleDollarSign, Clock, Download, XCircle } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { downloadCsv, label, money, nf, when } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Badge, Btn, Card, Empty, ErrorNote, Loading, PageHeader, Pager, Select, Stat } from '@/components/admin-panel/ui';

type Person = { id: number; displayName: string | null; email: string } | null;
type Payment = { id: number; amount: string; status: string; createdAt: string; updatedAt: string; listingId: number; buyer: Person; seller: Person; listing: { id: number; title: string } | null };
type Result = Paged<Payment> & { summary: { status: string; count: number; amount: number }[] };

const who = (p: Person) => (p ? <AdminLink href={`/users/${p.id}`} className="text-slate-700 hover:underline">{p.displayName || p.email}</AdminLink> : <span className="text-slate-400">—</span>);

export default function PaymentsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['admin', 'payments', status, page],
    queryFn: () => adminFetch<Result>(`/admin/payments${qs({ status, page, limit: 25 })}`),
    placeholderData: (prev) => prev,
  });
  const sum = (s: string) => q.data?.summary.find((x) => x.status === s) ?? { count: 0, amount: 0 };
  const rows = q.data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Payments"
        description="Card payments made through Suqly (Stripe). Amounts in AED."
        actions={
          <Btn disabled={!rows.length} onClick={() => downloadCsv('suqly-payments', rows.map((p) => ({ id: p.id, date: p.createdAt, status: p.status, amount: p.amount, listing: p.listingId, buyer: p.buyer?.email ?? '', seller: p.seller?.email ?? '' })))}>
            <Download className="h-4 w-4" /> CSV (this page)
          </Btn>
        }
      />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat label="Completed" value={money(sum('completed').amount)} hint={`${nf.format(sum('completed').count)} payments`} icon={CheckCircle2} tone="from-emerald-500 to-teal-500" />
            <Stat label="Pending" value={nf.format(sum('pending').count)} hint={money(sum('pending').amount)} icon={Clock} tone="from-amber-500 to-orange-500" />
            <Stat label="Failed" value={nf.format(sum('failed').count)} icon={XCircle} tone="from-rose-500 to-red-500" />
            <Stat label="Refunded" value={money(sum('refunded').amount)} hint={`${nf.format(sum('refunded').count)} payments`} icon={CircleDollarSign} tone="from-slate-500 to-slate-700" />
          </div>
          <div className="flex">
            <Select label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[['', 'All statuses'], ['completed', 'Completed'], ['pending', 'Pending'], ['failed', 'Failed'], ['refunded', 'Refunded']]} />
          </div>
          <Card className="overflow-hidden">
            <div className="-m-5">
              {!rows.length ? (
                <Empty title="No payments yet">Payments appear here once Stripe is switched on and buyers start paying through Suqly.</Empty>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Ad</th>
                        <th className="px-4 py-3">Buyer</th>
                        <th className="px-4 py-3">Seller</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 text-slate-500">{p.id}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-slate-600">{when(p.createdAt)}</td>
                          <td className="max-w-xs truncate px-4 py-3">
                            <a href={`${SITE_URL}/listings/${p.listingId}`} target="_blank" rel="noopener noreferrer" className="text-slate-800 hover:underline">{p.listing?.title ?? `Ad #${p.listingId}`}</a>
                          </td>
                          <td className="px-4 py-3">{who(p.buyer)}</td>
                          <td className="px-4 py-3">{who(p.seller)}</td>
                          <td className="px-4 py-3"><Badge value={p.status === 'completed' ? 'approved' : p.status === 'failed' ? 'rejected' : p.status} text={label(p.status)} /></td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">{money(p.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {q.data.total > 0 && <Pager page={q.data.page} pages={q.data.pages} total={q.data.total} onPage={setPage} />}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
