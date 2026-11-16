'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, ExternalLink } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { ago, downloadCsv, label, money, nf } from '@/lib/admin/format';
import { CATEGORIES, EMIRATES, SITE_URL } from '@/lib/site';
import { AdminLink, Badge, Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Pager, SearchBox, Select, Toast } from '@/components/admin-panel/ui';

type Row = {
  id: number; title: string; status: string; category: string; emirate: string; price: string; currency: string; viewCount: number; createdAt: string; publishedAt: string | null; userId: number;
  user?: { id: number; displayName: string | null; email: string } | null;
};

const STATUSES: [string, string][] = [['', 'All statuses'], ['active', 'Active'], ['reserved', 'Reserved'], ['paused', 'Paused'], ['on_hold', 'On hold'], ['pending_review', 'Pending review'], ['draft', 'Draft'], ['sold', 'Sold'], ['expired', 'Expired']];
const ACTIONS: { status: string; text: string; tone: 'success' | 'danger' | 'outline' }[] = [
  { status: 'active', text: 'Make live', tone: 'success' },
  { status: 'paused', text: 'Pause', tone: 'outline' },
  { status: 'on_hold', text: 'Put on hold', tone: 'danger' },
  { status: 'expired', text: 'Take down', tone: 'danger' },
];

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function ListingsAdminPage() {
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [emirate, setEmirate] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<{ row: Row; status: string } | null>(null);
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);
  const [exporting, setExporting] = useState(false);

  // Deep links from the command palette and overview: /listings?q=123
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) setSearch(q);
  }, []);
  const q = useDebounced(search);
  useEffect(() => setPage(1), [q, status, category, emirate, sort]);

  const filters = { q, status, category, emirate, sort };
  const list = useQuery({
    queryKey: ['admin', 'listings', filters, page],
    queryFn: () => adminFetch<Paged<Row>>(`/admin/listings${qs({ ...filters, page, limit: 25 })}`),
    placeholderData: (prev) => prev,
  });

  const change = useMutation({
    mutationFn: ({ id, status: s }: { id: number; status: string }) => adminFetch(`/admin/listings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: s, reason }) }),
    onSuccess: (_, v) => {
      setToast({ m: `Ad #${v.id} is now ${label(v.status).toLowerCase()}` });
      setTarget(null);
      setReason('');
      client.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows: Row[] = [];
      for (let p = 1; p <= 20; p++) {
        const r = await adminFetch<Paged<Row>>(`/admin/listings${qs({ ...filters, page: p, limit: 100 })}`);
        rows.push(...r.data);
        if (p >= r.pages) break;
      }
      downloadCsv('suqly-listings', rows.map((r) => ({ id: r.id, title: r.title, status: r.status, category: r.category, emirate: r.emirate, price: r.price, currency: r.currency, views: r.viewCount, sellerId: r.userId, sellerEmail: r.user?.email ?? '', created: r.createdAt })));
    } catch (e) {
      setToast({ m: (e as Error).message, tone: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const rows = list.data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Listings"
        description="Every ad on Suqly. Search by title or id, filter, and change status."
        actions={<Btn onClick={exportCsv} busy={exporting}><Download className="h-4 w-4" /> Export CSV</Btn>}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <SearchBox value={search} onChange={setSearch} placeholder="Search title or ad id" />
        <Select label="Status" value={status} onChange={setStatus} options={STATUSES} />
        <Select label="Category" value={category} onChange={setCategory} options={[['', 'All categories'], ...CATEGORIES.map((c) => [c.slug, c.name] as [string, string])]} />
        <Select label="Emirate" value={emirate} onChange={setEmirate} options={[['', 'All emirates'], ...EMIRATES.map((e) => [e.slug, e.name] as [string, string])]} />
        <Select label="Sort" value={sort} onChange={setSort} options={[['newest', 'Newest'], ['oldest', 'Oldest'], ['views', 'Most viewed'], ['price', 'Highest price']]} />
      </div>

      <Card className="overflow-hidden">
        <div className="-m-5">
          {list.isLoading && <Loading />}
          {list.error && <ErrorNote error={list.error} />}
          {list.data && !rows.length && <Empty title="No listings match">Try a different search or filter.</Empty>}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Ad</th>
                    <th className="px-4 py-3">Seller</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Views</th>
                    <th className="px-4 py-3">Posted</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="max-w-sm px-4 py-3">
                        <a href={`${SITE_URL}/listings/${r.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-slate-900 hover:underline">
                          <span className="truncate">{r.title}</span> <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                        </a>
                        <p className="text-xs text-slate-500">#{r.id} · {label(r.category)} · {label(r.emirate)}</p>
                      </td>
                      <td className="px-4 py-3">
                        {r.user ? <AdminLink href={`/users/${r.user.id}`} className="text-slate-700 hover:underline">{r.user.displayName || r.user.email}</AdminLink> : <span className="text-slate-400">#{r.userId}</span>}
                      </td>
                      <td className="px-4 py-3"><Badge value={r.status} /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-slate-700">{money(r.price, r.currency)}</td>
                      <td className="px-4 py-3 text-right text-slate-600">{nf.format(r.viewCount ?? 0)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">{ago(r.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <Select
                            label={`Change status of ad ${r.id}`}
                            value=""
                            onChange={(s) => s && setTarget({ row: r, status: s })}
                            options={[['', 'Change…'], ...ACTIONS.filter((a) => a.status !== r.status).map((a) => [a.status, a.text] as [string, string])]}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />}
        </div>
      </Card>

      <Dialog open={!!target} title={`${ACTIONS.find((a) => a.status === target?.status)?.text ?? 'Change'}: ad #${target?.row.id}`} onClose={() => setTarget(null)}>
        <p className="text-sm text-slate-600">“{target?.row.title}” changes from <b>{label(target?.row.status)}</b> to <b>{label(target?.status)}</b>. This is recorded in the audit log.</p>
        <label className="mt-4 block">
          <span className="text-sm font-medium text-slate-700">Note for the audit log <span className="font-normal text-slate-400">(optional)</span></span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value.slice(0, 300))} rows={2} className="mt-1.5 w-full rounded-lg border-0 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500" />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setTarget(null)}>Cancel</Btn>
          <Btn tone={ACTIONS.find((a) => a.status === target?.status)?.tone === 'danger' ? 'danger' : 'primary'} busy={change.isPending} onClick={() => target && change.mutate({ id: target.row.id, status: target.status })}>
            Confirm
          </Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
