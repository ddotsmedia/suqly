'use client';

import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminFetch } from '@/lib/admin/api';
import { label, nf } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { Card, Empty, ErrorNote, Loading } from '@/components/admin-panel/ui';

type Traffic = {
  days: number;
  since: string | null;
  totals: { pageViews: { value: number; previous: number }; visitors: { value: number; previous: number } };
  series: { day: string; pageViews: number; visitors: number; apiRequests: number; apiErrors: number }[];
  topPages: { path: string; views: number }[];
  topListings: { id: number; title: string; category: string; views: number }[];
};

const change = (v: number, p: number) => (p ? `${v >= p ? '+' : ''}${Math.round(((v - p) / p) * 100)}% vs previous` : 'no earlier data');

// Daily traffic kept in the database (not reset by restarts), for 7 to 365 days.
export default function TrafficHistory({ days }: { days: number }) {
  const q = useQuery({
    queryKey: ['admin', 'traffic', days],
    queryFn: () => adminFetch<{ data: Traffic }>(`/admin/traffic?days=${days}`).then((r) => r.data),
    refetchInterval: 5 * 60_000,
  });
  const t = q.data;
  return (
    <Card title={`Traffic history, last ${days} days`}>
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {t && !t.since && <Empty title="No traffic recorded yet">Daily traffic is saved every 5 minutes from now on.</Empty>}
      {t?.since && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Page views</p>
              <p className="text-2xl font-bold tabular-nums text-slate-900">{nf.format(t.totals.pageViews.value)}</p>
              <p className="text-xs text-slate-500">{change(t.totals.pageViews.value, t.totals.pageViews.previous)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Visitors (sum of daily)</p>
              <p className="text-2xl font-bold tabular-nums text-slate-900">{nf.format(t.totals.visitors.value)}</p>
              <p className="text-xs text-slate-500">{change(t.totals.visitors.value, t.totals.visitors.previous)}</p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={t.series} margin={{ left: -16, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={16} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area isAnimationActive={false} type="monotone" dataKey="pageViews" name="Page views" stroke="#6366f1" fill="#c7d2fe" strokeWidth={2} />
                <Area isAnimationActive={false} type="monotone" dataKey="visitors" name="Visitors" stroke="#14b8a6" fill="#99f6e4" fillOpacity={0.5} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-500">Recorded since {t.since}. Visitors are counted per day without storing who they are.</p>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-700">Top pages</h3>
              <ol className="divide-y divide-slate-100 text-sm">
                {t.topPages.map((p) => (
                  <li key={p.path} className="flex justify-between gap-3 py-1.5">
                    <span className="truncate font-mono text-xs text-slate-700">{p.path}</span>
                    <span className="tabular-nums text-slate-900">{nf.format(p.views)}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-700">Most viewed ads in this period</h3>
              {t.topListings.length ? (
                <ol className="divide-y divide-slate-100 text-sm">
                  {t.topListings.map((l) => (
                    <li key={l.id} className="flex justify-between gap-3 py-1.5">
                      <a href={`${SITE_URL}/listings/${l.id}`} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-slate-800 hover:underline">
                        {l.title} <span className="text-xs text-slate-500">· {label(l.category)}</span>
                      </a>
                      <span className="tabular-nums text-slate-900">{nf.format(l.views)}</span>
                    </li>
                  ))}
                </ol>
              ) : <p className="text-sm text-slate-500">No ad views recorded yet.</p>}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
