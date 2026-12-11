'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, Download, RefreshCw } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { downloadCsv, label, money, nf } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Btn, Card, Empty, ErrorNote, Loading, PageHeader } from '@/components/admin-panel/ui';
import { Funnel, Heatmap, TREND_SERIES, TrendChart } from '@/components/admin-panel/charts';
import TrafficHistory from '@/components/admin-panel/TrafficHistory';
import AiUsageNote from '@/components/admin-panel/AiUsageNote';

type Metric = { value: number; previous: number; change: number | null };
type Row = { key: string; newListings: number; live: number; views: number; avgPrice: number | null; enquiries: number; enquiriesPerAd: number };
type Analytics = {
  days: number;
  from: string;
  totals: Record<'signups' | 'listings' | 'messages' | 'reviews' | 'reports' | 'sales' | 'revenue' | 'conversations' | 'activeUsers', Metric>;
  series: { day: string; signups: number; listings: number; messages: number; activeUsers: number }[];
  verified: number;
  funnel: { seller: { step: string; count: number }[]; buyer: { step: string; count: number }[] };
  response: { conversations: number; replied: number; replyRate: number; withinHourRate: number; medianMinutes: number | null };
  categories: Row[];
  emirates: Row[];
  topListings: { id: number; title: string; category: string; price: string; currency: string; views: number; enquiries: number }[];
  topSellers: { id: number; name: string; email: string; enquiries: number; buyers: number; live: number; rating: number | null }[];
  heatmap: { dow: number; hour: number; count: number }[];
};

const RANGES = [7, 30, 90] as const;

function Change({ m, invert = false }: { m: Metric; invert?: boolean }) {
  if (m.change === null) return <span className="text-xs font-medium text-emerald-600">New this period</span>;
  if (m.change === 0) return <span className="text-xs text-slate-400">No change</span>;
  const good = invert ? m.change < 0 : m.change > 0;
  const Icon = m.change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold ${good ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />{Math.abs(m.change)}%
    </span>
  );
}

function Kpi({ name, m, invert, format = (v: number) => nf.format(v) }: { name: string; m: Metric; invert?: boolean; format?: (v: number) => string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{name}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900">{format(m.value)}</p>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <Change m={m} invert={invert} />
        <span className="text-[11px] text-slate-400">vs {format(m.previous)} before</span>
      </div>
    </div>
  );
}

function BreakdownTable({ rows, name }: { rows: Row[]; name: string }) {
  if (!rows.length) return <Empty title="No ads yet" />;
  return (
    <div className="-mx-5 -my-5 overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-5 py-2.5">{name}</th>
            <th className="px-3 py-2.5 text-right">Live ads</th>
            <th className="px-3 py-2.5 text-right">New in period</th>
            <th className="px-3 py-2.5 text-right">Views</th>
            <th className="px-3 py-2.5 text-right">Avg price</th>
            <th className="px-3 py-2.5 text-right">Enquiries</th>
            <th className="px-5 py-2.5 text-right">Per live ad</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r) => (
            <tr key={r.key} className="tabular-nums">
              <td className="px-5 py-2.5 font-medium text-slate-800">{label(r.key)}</td>
              <td className="px-3 py-2.5 text-right">{nf.format(r.live)}</td>
              <td className="px-3 py-2.5 text-right">{nf.format(r.newListings)}</td>
              <td className="px-3 py-2.5 text-right">{nf.format(r.views)}</td>
              <td className="px-3 py-2.5 text-right">{r.avgPrice == null ? '–' : money(r.avgPrice)}</td>
              <td className="px-3 py-2.5 text-right">{nf.format(r.enquiries)}</td>
              <td className="px-5 py-2.5 text-right">{r.enquiriesPerAd}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function minutes(m: number | null) {
  if (m == null) return '–';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h} h ${m % 60} min` : `${Math.round(h / 24)} days`;
}

export default function AnalyticsPage() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [show, setShow] = useState<string[]>(['activeUsers', 'signups', 'listings', 'messages']);
  const [split, setSplit] = useState<'categories' | 'emirates'>('categories');
  const q = useQuery({
    queryKey: ['admin', 'analytics', days],
    queryFn: () => adminFetch<{ data: Analytics }>(`/admin/analytics?days=${days}`).then((r) => r.data),
    placeholderData: keepPreviousData,
    refetchInterval: 5 * 60_000,
  });
  const d = q.data;

  const exportAll = () => {
    if (!d) return;
    downloadCsv(`suqly-daily-${days}d`, d.series);
    downloadCsv(`suqly-${split}-${days}d`, d[split].map((r) => ({ [split === 'categories' ? 'category' : 'emirate']: label(r.key), live_ads: r.live, new_ads: r.newListings, views: r.views, avg_price_aed: r.avgPrice ?? '', enquiries: r.enquiries, enquiries_per_ad: r.enquiriesPerAd })));
  };

  return (
    <>
      <PageHeader
        title="Analytics"
        description="How the marketplace is growing, compared with the period before. UAE time."
        actions={
          <>
            <div className="inline-flex rounded-lg bg-white p-0.5 shadow-sm ring-1 ring-slate-300" role="group" aria-label="Date range">
              {RANGES.map((r) => (
                <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${days === r ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
                  {r} days
                </button>
              ))}
            </div>
            <Btn onClick={() => q.refetch()} busy={q.isFetching} aria-label="Refresh"><RefreshCw className="h-4 w-4" /></Btn>
            <Btn onClick={exportAll} disabled={!d}><Download className="h-4 w-4" /> CSV</Btn>
          </>
        }
      />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {d && (
        <div className={`space-y-6 transition-opacity ${q.isPlaceholderData ? 'opacity-60' : ''}`}>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi name="Active users" m={d.totals.activeUsers} />
            <Kpi name="Sign-ups" m={d.totals.signups} />
            <Kpi name="New ads" m={d.totals.listings} />
            <Kpi name="Buyer conversations" m={d.totals.conversations} />
            <Kpi name="Messages" m={d.totals.messages} />
            <Kpi name="Reviews" m={d.totals.reviews} />
            <Kpi name="Reports" m={d.totals.reports} invert />
            <Kpi name="Revenue" m={d.totals.revenue} format={(v) => money(v)} />
          </div>

          <Card
            title={`Daily trend, last ${days} days`}
            action={
              <div className="flex flex-wrap justify-end gap-1">
                {TREND_SERIES.map((s) => {
                  const on = show.includes(s.key);
                  return (
                    <button
                      key={s.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setShow((cur) => (on ? cur.filter((k) => k !== s.key) : [...cur, s.key]))}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${on ? 'bg-white text-slate-800 ring-slate-300' : 'bg-slate-50 text-slate-400 ring-slate-200'}`}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: on ? s.color : '#cbd5e1' }} /> {s.name}
                    </button>
                  );
                })}
              </div>
            }
          >
            <TrendChart data={d.series} show={show} />
          </Card>

          <TrafficHistory days={days} />
          <AiUsageNote />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card title="Seller journey (people who joined in this period)">
              <Funnel steps={d.funnel.seller} color="#14b8a6" />
              <p className="mt-4 text-xs text-slate-500">{nf.format(d.verified)} of {nf.format(d.funnel.seller[0]?.count ?? 0)} verified their email or phone.</p>
            </Card>
            <Card title="Buyer journey (people who joined in this period)"><Funnel steps={d.funnel.buyer} color="#6366f1" /></Card>
            <Card title="Seller response to new enquiries">
              <dl className="grid grid-cols-2 gap-3">
                {[
                  ['Reply rate', `${d.response.replyRate}%`],
                  ['Replied within 1 hour', `${d.response.withinHourRate}%`],
                  ['Typical reply time', minutes(d.response.medianMinutes)],
                  ['New conversations', nf.format(d.response.conversations)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-slate-50 p-3">
                    <dt className="text-xs text-slate-500">{k}</dt>
                    <dd className="mt-1 text-xl font-bold tabular-nums text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[11px] text-slate-400">Typical reply time is the median time from a buyer&apos;s first message to the seller&apos;s first reply.</p>
            </Card>
          </div>

          <Card title="Busiest times (sign-ups, new ads and messages, UAE time)">
            {d.heatmap.length ? <Heatmap cells={d.heatmap} /> : <Empty title="No activity in this period" />}
          </Card>

          <Card
            title="Performance by"
            action={
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Group by">
                {(['categories', 'emirates'] as const).map((k) => (
                  <button key={k} type="button" aria-pressed={split === k} onClick={() => setSplit(k)} className={`rounded-md px-3 py-1 text-xs font-semibold ${split === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                    {k === 'categories' ? 'Category' : 'Emirate'}
                  </button>
                ))}
              </div>
            }
          >
            <BreakdownTable rows={d[split]} name={split === 'categories' ? 'Category' : 'Emirate'} />
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Most viewed live ads">
              {d.topListings.length ? (
                <ol className="-my-2 divide-y divide-slate-100">
                  {d.topListings.map((l, i) => (
                    <li key={l.id} className="flex items-center gap-3 py-2.5">
                      <span className="w-5 text-right text-xs font-semibold text-slate-400">{i + 1}</span>
                      <a href={`${SITE_URL}/listings/${l.id}`} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-800 hover:underline">{l.title}</span>
                        <span className="block text-xs text-slate-500">{label(l.category)} · {money(l.price, l.currency)}</span>
                      </a>
                      <span className="text-right text-xs tabular-nums text-slate-600"><b className="text-slate-900">{nf.format(l.views)}</b> views<br />{nf.format(l.enquiries)} enquiries</span>
                    </li>
                  ))}
                </ol>
              ) : <Empty title="No live ads" />}
            </Card>
            <Card title={`Sellers with the most enquiries, last ${days} days`}>
              {d.topSellers.length ? (
                <ol className="-my-2 divide-y divide-slate-100">
                  {d.topSellers.map((s, i) => (
                    <li key={s.id} className="flex items-center gap-3 py-2.5">
                      <span className="w-5 text-right text-xs font-semibold text-slate-400">{i + 1}</span>
                      <AdminLink href={`/users/${s.id}`} className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-800 hover:underline">{s.name || s.email}</span>
                        <span className="block truncate text-xs text-slate-500">{nf.format(s.live)} live ads{s.rating != null ? ` · ${s.rating}★` : ''}</span>
                      </AdminLink>
                      <span className="text-right text-xs tabular-nums text-slate-600"><b className="text-slate-900">{nf.format(s.enquiries)}</b> enquiries<br />{nf.format(s.buyers)} buyers</span>
                    </li>
                  ))}
                </ol>
              ) : <Empty title="No enquiries in this period" />}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
