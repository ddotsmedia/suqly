'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, BellRing, CheckCircle2, Clock, ExternalLink, Info, Lightbulb, RefreshCw } from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminFetch } from '@/lib/admin/api';
import { ago, nf } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Btn, Card, Empty, ErrorNote, Loading, PageHeader, Toast } from '@/components/admin-panel/ui';

type Insight = { tone: 'good' | 'warn' | 'info'; title: string; detail: string; href?: string };
type Data = {
  insights: Insight[];
  segments: Record<'both' | 'sellers' | 'buyers' | 'inactive', number>;
  ratings: { avg: number | null; stars: { stars: number; count: number }[] };
  reportReasons: { reason: string; count: number }[];
  unanswered: { total: number; rows: { listingId: number; title: string; sellerId: number; seller: string; buyer: string; since: string }[] };
  firstEnquiryHours: number | null;
  liveAds: number;
  zeroEnquiryAds: number;
};

const TONE = {
  good: { icon: CheckCircle2, ring: 'ring-emerald-200', bg: 'from-emerald-50 to-white', fg: 'text-emerald-600' },
  warn: { icon: AlertTriangle, ring: 'ring-amber-200', bg: 'from-amber-50 to-white', fg: 'text-amber-600' },
  info: { icon: Info, ring: 'ring-indigo-200', bg: 'from-indigo-50 to-white', fg: 'text-indigo-600' },
};
const SEG = [
  { key: 'both', name: 'Buy and sell', color: '#8b5cf6' },
  { key: 'sellers', name: 'Sellers only', color: '#14b8a6' },
  { key: 'buyers', name: 'Buyers only', color: '#6366f1' },
  { key: 'inactive', name: 'Not active yet', color: '#cbd5e1' },
] as const;
const tip = { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 };

export default function InsightsPage() {
  const q = useQuery({ queryKey: ['admin', 'insights'], queryFn: () => adminFetch<{ data: Data }>('/admin/insights').then((r) => r.data), refetchInterval: 5 * 60_000 });
  const [selected, setSelected] = useState<number[]>([]);
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);
  const nudge = useMutation({
    mutationFn: (ids: number[]) => adminFetch<{ data: { sent: number } }>('/admin/insights/nudge-unanswered', { method: 'POST', body: JSON.stringify({ listingIds: ids }) }).then((r) => r.data),
    onSuccess: (r) => { setToast({ m: `Reminder sent for ${r.sent} waiting buyer${r.sent === 1 ? "" : "s"}.` }); setSelected([]); },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  const d = q.data;
  const segData = d ? SEG.map((s) => ({ ...s, value: d.segments[s.key] })) : [];
  const segTotal = segData.reduce((t, s) => t + s.value, 0);
  const ratingTotal = d?.ratings.stars.reduce((t, s) => t + s.count, 0) ?? 0;
  const rows = d?.unanswered.rows ?? [];
  const allIds = [...new Set(rows.map((r) => r.listingId))];

  return (
    <>
      <PageHeader
        title="Insights"
        description="What the numbers are saying, in plain words, and what you can do about it."
        actions={<Btn onClick={() => q.refetch()} busy={q.isFetching}><RefreshCw className="h-4 w-4" /> Refresh</Btn>}
      />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {d && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {d.insights.map((i) => {
              const t = TONE[i.tone];
              const Icon = t.icon;
              const body = (
                <div className={`h-full rounded-2xl bg-linear-to-br ${t.bg} p-4 ring-1 ${t.ring} transition hover:-translate-y-0.5 hover:shadow-md`}>
                  <div className="flex items-start gap-3">
                    <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${t.fg}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{i.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{i.detail}</p>
                      {i.href && <p className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${t.fg}`}>Open <ArrowRight className="h-3 w-3" /></p>}
                    </div>
                  </div>
                </div>
              );
              return i.href ? <AdminLink key={i.title} href={i.href} className="block">{body}</AdminLink> : <div key={i.title}>{body}</div>;
            })}
            {!d.insights.length && <Card><Empty title="Not enough data yet"><Lightbulb className="mx-auto mt-2 h-5 w-5" /></Empty></Card>}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              ['Live ads', nf.format(d.liveAds), 'on the site now'],
              ['No enquiries yet', nf.format(d.zeroEnquiryAds), `${d.liveAds ? Math.round((d.zeroEnquiryAds / d.liveAds) * 100) : 0}% of live ads`],
              ['First enquiry after', d.firstEnquiryHours == null ? '–' : d.firstEnquiryHours < 48 ? `${d.firstEnquiryHours} h` : `${Math.round(d.firstEnquiryHours / 24)} days`, 'median, ads from the last 90 days'],
              ['Buyers waiting', nf.format(d.unanswered.total), 'no reply for over 24 h'],
            ].map(([k, v, h]) => (
              <div key={k} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{k}</p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">{v}</p>
                <p className="text-xs text-slate-500">{h}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card title="Who is active">
              <div className="relative h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie isAnimationActive={false} data={segData} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="88%" paddingAngle={2} stroke="none">
                      {segData.map((s) => <Cell key={s.key} fill={s.color} />)}
                    </Pie>
                    <Tooltip contentStyle={tip} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-2xl font-bold text-slate-900">{nf.format(segTotal)}</p>
                  <p className="text-xs text-slate-500">accounts</p>
                </div>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {segData.map((s) => (
                  <li key={s.key} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name} <b className="ml-auto tabular-nums">{s.value}</b></li>
                ))}
              </ul>
            </Card>

            <Card title={`Reviews${d.ratings.avg != null ? ` · average ${d.ratings.avg}★` : ''}`}>
              <ul className="space-y-2.5">
                {d.ratings.stars.map((s) => (
                  <li key={s.stars} className="flex items-center gap-3 text-sm">
                    <span className="w-8 shrink-0 font-semibold text-slate-700">{s.stars}★</span>
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span className="block h-full rounded-full bg-linear-to-r from-amber-400 to-orange-500" style={{ width: `${ratingTotal ? (s.count / ratingTotal) * 100 : 0}%` }} />
                    </span>
                    <span className="w-8 text-right tabular-nums text-slate-500">{s.count}</span>
                  </li>
                ))}
              </ul>
              {!ratingTotal && <p className="mt-3 text-xs text-slate-500">No reviews yet.</p>}
            </Card>

            <Card title="Why ads get reported">
              {d.reportReasons.length ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={d.reportReasons} layout="vertical" margin={{ left: 0, right: 12 }}>
                      <XAxis type="number" hide allowDecimals={false} />
                      <YAxis type="category" dataKey="reason" width={120} tick={{ fontSize: 11, fill: '#334155' }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tip} cursor={{ fill: '#f1f5f9' }} />
                      <Bar isAnimationActive={false} dataKey="count" name="Reports" fill="#f43f5e" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="text-sm text-slate-500">No reports yet.</p>}
            </Card>
          </div>

          <section id="unanswered" className="scroll-mt-20 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
            <header className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Clock className="h-4 w-4 text-amber-500" /> Buyers waiting for a reply ({nf.format(d.unanswered.total)})</h2>
                <p className="text-xs text-slate-500">Oldest first. A reminder goes to the seller&apos;s notifications; the message itself stays private.</p>
              </div>
              {rows.length > 0 && (
                <div className="flex gap-2">
                  <Btn size="sm" onClick={() => setSelected(selected.length === allIds.length ? [] : allIds)}>{selected.length === allIds.length ? 'Clear' : 'Select all'}</Btn>
                  <Btn size="sm" tone="primary" disabled={!selected.length} busy={nudge.isPending} onClick={() => nudge.mutate(selected)}><BellRing className="h-3.5 w-3.5" /> Remind {selected.length || ''} seller{selected.length === 1 ? '' : 's'}</Btn>
                </div>
              )}
            </header>
            {rows.length ? (
              <ul className="divide-y divide-slate-100">
                {rows.map((r, i) => (
                  <li key={`${r.listingId}-${i}`} className="flex items-center gap-3 px-5 py-3">
                    <input type="checkbox" className="h-4 w-4 rounded" aria-label={`Select ${r.title}`} checked={selected.includes(r.listingId)} onChange={(e) => setSelected((s) => (e.target.checked ? [...new Set([...s, r.listingId])] : s.filter((x) => x !== r.listingId)))} />
                    <div className="min-w-0 flex-1">
                      <a href={`${SITE_URL}/listings/${r.listingId}`} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 text-sm font-medium text-slate-800 hover:underline"><span className="truncate">{r.title}</span><ExternalLink className="h-3 w-3 shrink-0 text-slate-400" /></a>
                      <p className="truncate text-xs text-slate-500">{r.buyer} asked · seller <AdminLink href={`/users/${r.sellerId}`} className="text-indigo-600 hover:underline">{r.seller}</AdminLink></p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">{ago(r.since)}</span>
                  </li>
                ))}
              </ul>
            ) : <Empty title="Nobody is waiting">Every buyer has had a reply within a day.</Empty>}
          </section>
        </div>
      )}
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
