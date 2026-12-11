'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Camera, Clock, ExternalLink, FileText, Tag } from 'lucide-react';
import { adminFetch, qs } from '@/lib/admin/api';
import { ago, label, money, nf } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Btn, Card, Empty, ErrorNote, Loading, PageHeader, Pager, Toast } from '@/components/admin-panel/ui';

type QType = 'no_photos' | 'short_description' | 'no_price' | 'stale';
type Row = { id: number; title: string; category: string; price: string; currency: string; views: number; created: string; descLength: number; photos: number; sellerId: number; seller: string; email: string };
type Result = { type: QType; counts: Record<QType | 'live', number>; data: Row[]; total: number; page: number; pages: number };

const TYPES: { key: QType; name: string; hint: string; icon: React.ComponentType<{ className?: string }>; color: string }[] = [
  { key: 'no_photos', name: 'No photos', hint: 'Ads without a single picture', icon: Camera, color: '#ec4899' },
  { key: 'short_description', name: 'Short description', hint: 'Under 40 characters', icon: FileText, color: '#f59e0b' },
  { key: 'no_price', name: 'No price', hint: 'Price missing or 0 (jobs excluded)', icon: Tag, color: '#6366f1' },
  { key: 'stale', name: 'No enquiries in 30+ days', hint: 'Live a month, nobody asked', icon: Clock, color: '#64748b' },
];

export default function QualityPage() {
  const client = useQueryClient();
  const [type, setType] = useState<QType>('no_photos');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number[]>([]);
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('type') as QType | null;
    if (t && TYPES.some((x) => x.key === t)) setType(t); // eslint-disable-line react-hooks/set-state-in-effect -- deep link from Insights
  }, []);

  const q = useQuery({ queryKey: ['admin', 'quality', type, page], queryFn: () => adminFetch<Result>(`/admin/quality${qs({ type, page, limit: 25 })}`), placeholderData: (p) => p });
  const nudge = useMutation({
    mutationFn: (ids: number[]) => adminFetch<{ data: { sent: number } }>('/admin/quality/nudge', { method: 'POST', body: JSON.stringify({ type, ids }) }).then((r) => r.data),
    onSuccess: (r) => { setToast({ m: `Tip sent to the sellers of ${r.sent} ad${r.sent === 1 ? '' : 's'}.` }); setSelected([]); client.invalidateQueries({ queryKey: ['admin', 'audit'] }); },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  const d = q.data;
  const rows = d?.data ?? [];
  const allChecked = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const healthy = d ? Math.max(0, 100 - Math.round(((d.counts.no_photos + d.counts.short_description + d.counts.no_price) / Math.max(1, d.counts.live * 3)) * 100)) : 0;

  return (
    <>
      <PageHeader title="Ad quality" description="Live ads that are likely to sell slowly. Send the seller a friendly tip with one click; it appears in their notifications." />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {d && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            <div className="col-span-2 rounded-2xl bg-linear-to-br from-indigo-600 to-violet-600 p-4 text-white shadow-sm lg:col-span-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-100">Quality score</p>
              <p className="mt-1.5 text-3xl font-bold tabular-nums">{healthy}<span className="text-lg">/100</span></p>
              <p className="text-xs text-indigo-100">{nf.format(d.counts.live)} live ads checked</p>
            </div>
            {TYPES.map((t) => {
              const Icon = t.icon;
              const on = type === t.key;
              return (
                <button key={t.key} type="button" aria-pressed={on} onClick={() => { setType(t.key); setPage(1); setSelected([]); }} className={`rounded-2xl bg-white p-4 text-left shadow-sm ring-1 transition hover:-translate-y-0.5 ${on ? 'ring-2 ring-indigo-500' : 'ring-slate-200/70'}`}>
                  <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500"><Icon className="h-4 w-4" />{t.name}</span>
                  <span className="mt-1.5 block text-2xl font-bold tabular-nums" style={{ color: d.counts[t.key] ? t.color : '#0f172a' }}>{nf.format(d.counts[t.key])}</span>
                  <span className="block text-xs text-slate-500">{t.hint}</span>
                </button>
              );
            })}
          </div>

          {selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-indigo-50 px-4 py-3 ring-1 ring-indigo-200">
              <span className="text-sm font-semibold text-indigo-900">{selected.length} selected</span>
              <Btn size="sm" tone="primary" busy={nudge.isPending} onClick={() => nudge.mutate(selected)}><BellRing className="h-3.5 w-3.5" /> Send tip to sellers</Btn>
              <Btn size="sm" tone="ghost" onClick={() => setSelected([])}>Clear</Btn>
            </div>
          )}

          <Card className="overflow-hidden">
            <div className="-m-5">
              {!rows.length ? <Empty title="Nothing to fix here">Every live ad passes this check.</Empty> : (
                <ul className="divide-y divide-slate-100">
                  <li className="flex items-center gap-3 bg-slate-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <input type="checkbox" aria-label="Select all on this page" className="h-4 w-4 rounded" checked={allChecked} onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])} />
                    {TYPES.find((t) => t.key === type)?.name}, most viewed first
                  </li>
                  {rows.map((r) => (
                    <li key={r.id} className={`flex items-center gap-3 px-5 py-3 ${selected.includes(r.id) ? 'bg-indigo-50/50' : ''}`}>
                      <input type="checkbox" aria-label={`Select ad ${r.id}`} className="h-4 w-4 rounded" checked={selected.includes(r.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, r.id] : s.filter((x) => x !== r.id)))} />
                      <div className="min-w-0 flex-1">
                        <a href={`${SITE_URL}/listings/${r.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 text-sm font-medium text-slate-900 hover:underline"><span className="truncate">{r.title}</span><ExternalLink className="h-3 w-3 shrink-0 text-slate-400" /></a>
                        <p className="truncate text-xs text-slate-500">
                          #{r.id} · {label(r.category)} · {Number(r.price) ? money(r.price, r.currency) : 'no price'} · {r.photos} photo{r.photos === 1 ? '' : 's'} · {r.descLength} chars · seller <AdminLink href={`/users/${r.sellerId}`} className="text-indigo-600 hover:underline">{r.seller}</AdminLink>
                        </p>
                      </div>
                      <span className="hidden text-right text-xs tabular-nums text-slate-500 sm:block"><b className="text-slate-900">{nf.format(r.views)}</b> views<br />{ago(r.created)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {d.total > 0 && <Pager page={d.page} pages={d.pages} total={d.total} onPage={setPage} />}
            </div>
          </Card>
        </div>
      )}
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
