'use client';

import { Fragment } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { label } from '@/lib/admin/format';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#0ea5e9', '#64748b', '#ef4444'];

export function ActivityChart({ data }: { data: { day: string; signups: number; listings: number; messages: number }[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
          <defs>
            {[['signups', '#6366f1'], ['listings', '#14b8a6'], ['messages', '#ec4899']].map(([k, c]) => (
              <linearGradient key={k} id={`g-${k}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c} stopOpacity={0.35} />
                <stop offset="100%" stopColor={c} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Area isAnimationActive={false} type="monotone" dataKey="signups" name="Sign-ups" stroke="#6366f1" strokeWidth={2} fill="url(#g-signups)" />
          <Area isAnimationActive={false} type="monotone" dataKey="listings" name="New ads" stroke="#14b8a6" strokeWidth={2} fill="url(#g-listings)" />
          <Area isAnimationActive={false} type="monotone" dataKey="messages" name="Messages" stroke="#ec4899" strokeWidth={2} fill="url(#g-messages)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarList({ data }: { data: { key: string; count: number }[] }) {
  const rows = data.map((d) => ({ name: label(d.key), count: d.count }));
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12, fill: '#334155' }} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
          <Bar isAnimationActive={false} dataKey="count" name="Live ads" radius={[0, 6, 6, 0]}>
            {rows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Donut({ data }: { data: { key: string; count: number }[] }) {
  const rows = data.map((d) => ({ name: label(d.key), value: d.count }));
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <div className="relative h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie isAnimationActive={false} data={rows} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={2} stroke="none">
            {rows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-x-0 top-[38%] text-center">
        <p className="text-2xl font-bold text-slate-900">{total.toLocaleString('en-AE')}</p>
        <p className="text-xs text-slate-500">ads</p>
      </div>
    </div>
  );
}

const tip = { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 };
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' });

// Per-minute lines for the Live page. `series` picks which keys to draw.
export function MinuteChart({ data, series, height = 'h-56' }: { data: Record<string, number | string>[]; series: { key: string; name: string; color: string }[]; height?: string }) {
  return (
    <div className={height}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`m-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="minute" tickFormatter={hhmm} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={32} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tip} labelFormatter={(v) => (typeof v === 'string' ? hhmm(v) : '')} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          {series.map((s) => (
            <Area key={s.key} isAnimationActive={false} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} fill={`url(#m-${s.key})`} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StackedMinutes({ data }: { data: { minute: string; signups: number; listings: number; messages: number }[] }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="minute" tickFormatter={hhmm} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={32} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tip} cursor={{ fill: '#f1f5f9' }} labelFormatter={(v) => (typeof v === 'string' ? hhmm(v) : '')} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar isAnimationActive={false} stackId="a" dataKey="signups" name="Sign-ups" fill="#6366f1" />
          <Bar isAnimationActive={false} stackId="a" dataKey="listings" name="New ads" fill="#14b8a6" />
          <Bar isAnimationActive={false} stackId="a" dataKey="messages" name="Messages" fill="#ec4899" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export const TREND_SERIES = [
  { key: 'activeUsers', name: 'Active users', color: '#f59e0b' },
  { key: 'signups', name: 'Sign-ups', color: '#6366f1' },
  { key: 'listings', name: 'New ads', color: '#14b8a6' },
  { key: 'messages', name: 'Messages', color: '#ec4899' },
] as const;

export function TrendChart({ data, show }: { data: Record<string, number | string>[]; show: string[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
          <defs>
            {TREND_SERIES.map((s) => (
              <linearGradient key={s.key} id={`t-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tip} />
          {TREND_SERIES.filter((s) => show.includes(s.key)).map((s) => (
            <Area key={s.key} isAnimationActive={false} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} fill={`url(#t-${s.key})`} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// Each step as a bar; shows share of the first step and of the step before.
export function Funnel({ steps, color }: { steps: { step: string; count: number }[]; color: string }) {
  const first = steps[0]?.count || 0;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const ofFirst = first ? (s.count / first) * 100 : 0;
        const prev = i ? steps[i - 1].count : 0;
        return (
          <li key={s.step}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium text-slate-700">{s.step}</span>
              <span className="tabular-nums text-slate-900"><b>{s.count.toLocaleString('en-AE')}</b>{i > 0 && <span className="ml-2 text-xs text-slate-500">{first ? `${Math.round(ofFirst)}%` : '–'}</span>}</span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full" style={{ width: `${i === 0 ? (first ? 100 : 0) : ofFirst}%`, background: color }} />
            </div>
            {i > 0 && <p className="mt-0.5 text-[11px] text-slate-400">{prev ? `${Math.round((s.count / prev) * 100)}% of the step before` : 'No one reached the step before'}</p>}
          </li>
        );
      })}
    </ol>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Activity by weekday and hour (UAE time). Darker = busier.
export function Heatmap({ cells }: { cells: { dow: number; hour: number; count: number }[] }) {
  const grid = new Map(cells.map((c) => [`${c.dow}-${c.hour}`, c.count]));
  const max = Math.max(1, ...cells.map((c) => c.count));
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[640px] gap-0.5 text-[10px]" style={{ gridTemplateColumns: '2.5rem repeat(24, minmax(0, 1fr))' }}>
        <span />
        {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-center text-slate-400">{h % 3 === 0 ? h : ''}</span>)}
        {DAYS.map((d, i) => (
          <Fragment key={d}>
            <span className="pr-2 text-right font-medium leading-6 text-slate-500">{d}</span>
            {Array.from({ length: 24 }, (_, h) => {
              const v = grid.get(`${i + 1}-${h}`) ?? 0;
              const a = v ? 0.15 + (v / max) * 0.85 : 0;
              return <span key={h} title={`${d} ${String(h).padStart(2, '0')}:00 · ${v}`} aria-label={`${d} ${h}:00, ${v}`} className="h-6 rounded" style={{ background: v ? `rgba(99,102,241,${a.toFixed(2)})` : '#f1f5f9' }} />;
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
