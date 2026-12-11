'use client';

import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminFetch } from '@/lib/admin/api';
import { downloadCsv, nf } from '@/lib/admin/format';
import { Btn, Card, ErrorNote, Loading, PageHeader } from '@/components/admin-panel/ui';

type Data = {
  weeks: number;
  rows: { cohort: string; size: number; weeks: { k: number; active: number; pct: number }[] }[];
  average: { k: number; pct: number }[];
};

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function cell(pct: number) {
  if (!pct) return { background: '#f8fafc', color: '#94a3b8' };
  const a = 0.12 + (pct / 100) * 0.88;
  return { background: `rgba(124,58,237,${a.toFixed(2)})`, color: a > 0.5 ? '#fff' : '#3b0764' };
}

export default function CohortsPage() {
  const [weeks, setWeeks] = useState(8);
  const q = useQuery({ queryKey: ['admin', 'cohorts', weeks], queryFn: () => adminFetch<{ data: Data }>(`/admin/cohorts?weeks=${weeks}`).then((r) => r.data), placeholderData: keepPreviousData });
  const d = q.data;
  const curve = d?.average.filter((a) => a.k > 0).map((a) => ({ week: `Week ${a.k}`, pct: a.pct })) ?? [];

  return (
    <>
      <PageHeader
        title="Retention"
        description="People who joined each week, and what share of them were active again in later weeks (posted an ad, sent a message or left a review)."
        actions={
          <>
            <div className="inline-flex rounded-lg bg-white p-0.5 shadow-sm ring-1 ring-slate-300" role="group" aria-label="Weeks">
              {[4, 8, 12].map((w) => (
                <button key={w} type="button" aria-pressed={weeks === w} onClick={() => setWeeks(w)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${weeks === w ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>{w} weeks</button>
              ))}
            </div>
            <Btn disabled={!d} onClick={() => d && downloadCsv(`suqly-retention-${weeks}w`, d.rows.map((r) => ({ week_joined: r.cohort, people: r.size, ...Object.fromEntries(r.weeks.map((w) => [`week_${w.k}_pct`, w.pct])) })))}><Download className="h-4 w-4" /> CSV</Btn>
          </>
        }
      />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {d && (
        <div className="space-y-6">
          <Card title="Weekly groups (UAE weeks, Monday start)">
            <div className="-mx-5 -my-5 overflow-x-auto p-5">
              <table className="w-full min-w-[640px] border-separate border-spacing-1 text-xs">
                <thead>
                  <tr className="text-slate-500">
                    <th className="px-2 py-1 text-left font-semibold">Joined week of</th>
                    <th className="px-2 py-1 text-right font-semibold">People</th>
                    {Array.from({ length: d.weeks }, (_, k) => <th key={k} className="px-1 py-1 text-center font-semibold">{k === 0 ? 'Joined' : `+${k}w`}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {d.rows.map((r) => (
                    <tr key={r.cohort}>
                      <td className="whitespace-nowrap px-2 py-1.5 font-medium text-slate-700">{fmt(r.cohort)}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums text-slate-900">{nf.format(r.size)}</td>
                      {Array.from({ length: d.weeks }, (_, k) => {
                        const w = r.weeks[k];
                        if (!w) return <td key={k} />;
                        return (
                          <td key={k} className="rounded-md px-1 py-1.5 text-center font-semibold tabular-nums" style={r.size ? cell(w.pct) : { background: '#f8fafc', color: '#cbd5e1' }} title={`${w.active} of ${r.size} active`}>
                            {r.size ? `${w.pct}%` : '–'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card title="Average return rate after joining">
            {curve.length ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={curve} margin={{ left: -16, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="ret" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c3aed" stopOpacity={0.35} /><stop offset="100%" stopColor="#7c3aed" stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                    <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} formatter={(v) => [`${v}%`, 'Active again']} />
                    <Area isAnimationActive={false} type="monotone" dataKey="pct" stroke="#7c3aed" strokeWidth={2.5} fill="url(#ret)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="text-sm text-slate-500">Needs at least two weeks of sign-ups.</p>}
          </Card>
        </div>
      )}
    </>
  );
}
