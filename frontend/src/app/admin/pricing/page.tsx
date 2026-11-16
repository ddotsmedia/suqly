'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminFetch } from '@/lib/admin/api';
import { label, money, nf } from '@/lib/admin/format';
import { Card, Empty, ErrorNote, Loading, PageHeader } from '@/components/admin-panel/ui';

type Cat = { key: string; count: number; min: number; p25: number; median: number; p75: number; max: number; avg: number };
type Data = {
  categories: Cat[];
  category: string | null;
  histogram: { from: number; to: number; count: number }[];
  byEmirate: { key: string; count: number; median: number }[];
  trend: { week: string; count: number; median: number }[];
};

const compact = new Intl.NumberFormat('en-AE', { notation: 'compact', maximumFractionDigits: 1 });
const tip = { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 };

// Box-style range: low (25%) to high (75%) band with a median tick, across min..max.
function Range({ c }: { c: Cat }) {
  const lo = Math.log10(Math.max(1, c.min));
  const hi = Math.log10(Math.max(c.min + 1, c.max));
  const at = (v: number) => (hi === lo ? 50 : ((Math.log10(Math.max(1, v)) - lo) / (hi - lo)) * 100);
  return (
    <div className="relative h-3 rounded-full bg-slate-100">
      <div className="absolute inset-y-0 rounded-full bg-linear-to-r from-indigo-300 to-violet-400" style={{ left: `${at(c.p25)}%`, width: `${Math.max(2, at(c.p75) - at(c.p25))}%` }} />
      <div className="absolute -inset-y-1 w-1 rounded bg-slate-900" style={{ left: `calc(${at(c.median)}% - 2px)` }} title={`Typical ${money(c.median)}`} />
    </div>
  );
}

export default function PricingPage() {
  const [category, setCategory] = useState<string>('');
  const q = useQuery({ queryKey: ['admin', 'pricing', category], queryFn: () => adminFetch<{ data: Data }>(`/admin/pricing${category ? `?category=${category}` : ''}`).then((r) => r.data), placeholderData: keepPreviousData });
  const d = q.data;
  const sel = d?.categories.find((c) => c.key === d.category);

  return (
    <>
      <PageHeader title="Pricing" description="Prices of live ads in AED. The bar shows the middle half of prices, the black mark is the typical (median) price." />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {d && !d.categories.length && <Card><Empty title="No priced ads yet" /></Card>}
      {d && d.categories.length > 0 && (
        <div className={`space-y-6 transition-opacity ${q.isPlaceholderData ? 'opacity-60' : ''}`}>
          <Card title="Price ranges by category">
            <ul className="space-y-1">
              {d.categories.map((c) => (
                <li key={c.key}>
                  <button type="button" onClick={() => setCategory(c.key)} aria-pressed={d.category === c.key} className={`grid w-full grid-cols-[7rem_1fr] items-center gap-3 rounded-xl px-3 py-2.5 text-left sm:grid-cols-[9rem_1fr_15rem] ${d.category === c.key ? 'bg-indigo-50 ring-1 ring-indigo-200' : 'hover:bg-slate-50'}`}>
                    <span className="text-sm font-semibold text-slate-800">{label(c.key)} <span className="block text-[11px] font-normal text-slate-500">{nf.format(c.count)} ads</span></span>
                    <Range c={c} />
                    <span className="col-span-2 text-xs tabular-nums text-slate-600 sm:col-span-1 sm:text-right">
                      {compact.format(c.min)} – <b className="text-slate-900">{money(c.median)}</b> – {compact.format(c.max)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          {sel && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {[
                  ['Typical price', money(sel.median)],
                  ['Middle half', `${compact.format(sel.p25)} – ${compact.format(sel.p75)}`],
                  ['Average', money(sel.avg)],
                  ['Live ads', nf.format(sel.count)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label(sel.key)} · {k}</p>
                    <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900">{v}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <Card title={`How ${label(sel.key)} prices are spread`}>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={d.histogram.map((h) => ({ ...h, range: `${compact.format(h.from)}–${compact.format(h.to)}` }))} margin={{ left: -20, right: 8, top: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="range" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={tip} cursor={{ fill: '#f1f5f9' }} formatter={(v) => [v, 'Ads']} />
                        <Bar isAnimationActive={false} dataKey="count" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
                <Card title="Typical price of new ads, by week">
                  {d.trend.length > 1 ? (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={d.trend} margin={{ left: 0, right: 8, top: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                          <XAxis dataKey="week" tickFormatter={(w: string) => w.slice(5)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                          <YAxis tickFormatter={(v: number) => compact.format(v)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                          <Tooltip contentStyle={tip} formatter={(v) => [money(Number(v)), 'Typical price']} />
                          <Line isAnimationActive={false} type="monotone" dataKey="median" stroke="#14b8a6" strokeWidth={2.5} dot={{ r: 3 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : <p className="text-sm text-slate-500">Needs new ads in at least two different weeks.</p>}
                </Card>
              </div>
              <Card title={`${label(sel.key)}: typical price by emirate`}>
                {d.byEmirate.length ? (
                  <ul className="space-y-2.5">
                    {d.byEmirate.map((e) => {
                      const max = d.byEmirate[0].median || 1;
                      return (
                        <li key={e.key} className="grid grid-cols-[7rem_1fr_7rem] items-center gap-3 text-sm">
                          <span className="font-medium text-slate-700">{label(e.key)}</span>
                          <span className="h-2.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-linear-to-r from-teal-400 to-emerald-500" style={{ width: `${(e.median / max) * 100}%` }} /></span>
                          <span className="text-right tabular-nums text-slate-900">{money(e.median)} <span className="text-[11px] text-slate-400">({e.count})</span></span>
                        </li>
                      );
                    })}
                  </ul>
                ) : <p className="text-sm text-slate-500">No data.</p>}
              </Card>
            </>
          )}
        </div>
      )}
    </>
  );
}
