'use client';

import { Area, AreaChart, CartesianGrid, Line, ComposedChart, ResponsiveContainer, Tooltip, Treemap, XAxis, YAxis } from 'recharts';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { label } from '@/lib/admin/format';

const nf = new Intl.NumberFormat('en-AE');
const compact = new Intl.NumberFormat('en-AE', { notation: 'compact', maximumFractionDigits: 1 });
const tip = { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 10px 30px -12px rgba(15,23,42,.25)' };

export type Metric = { value: number; previous: number; change: number | null };

export function Change({ m, invert = false, light = false }: { m: Metric; invert?: boolean; light?: boolean }) {
  if (m.change === 0) return <span className={`inline-flex items-center gap-0.5 text-xs ${light ? 'text-white/70' : 'text-slate-400'}`}><Minus className="h-3 w-3" aria-hidden="true" /> flat</span>;
  if (m.change === null) return <span className={`text-xs font-semibold ${light ? 'text-emerald-200' : 'text-emerald-600'}`}>new</span>;
  const good = invert ? m.change < 0 : m.change > 0;
  const Icon = m.change > 0 ? ArrowUpRight : ArrowDownRight;
  const tone = light ? (good ? 'bg-white/15 text-emerald-100' : 'bg-white/15 text-rose-100') : good ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700';
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold ${tone}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />{Math.abs(m.change)}%
    </span>
  );
}

export function Sparkline({ data, k, color, height = 44 }: { data: Record<string, number | string>[]; k: string; color: string; height?: number }) {
  const id = `sp-${k}-${color.replace('#', '')}`;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.45} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Tooltip contentStyle={tip} labelFormatter={(_, p) => String(p?.[0]?.payload?.day ?? '')} formatter={(v) => [nf.format(Number(v)), '']} separator="" />
          <Area isAnimationActive={false} type="monotone" dataKey={k} stroke={color} strokeWidth={2} fill={`url(#${id})`} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// Headline number with a 4-week sparkline and change vs the week before.
export function KpiCard({ title, value, sub, m, data, k, color, icon: Icon, invert }: {
  title: string; value: string; sub?: string; m: Metric; data: Record<string, number | string>[]; k: string; color: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; invert?: boolean;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-10 blur-2xl transition group-hover:opacity-20" style={{ background: color }} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-[28px]">{value}</p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${color}1a` }}>
          <Icon className="h-4.5 w-4.5" style={{ color }} />
        </span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <Change m={m} invert={invert} />
        <span className="truncate text-[11px] text-slate-400">{sub ?? 'last 7 days vs week before'}</span>
      </div>
      <div className="-mx-1 mt-2"><Sparkline data={data} k={k} color={color} /></div>
    </div>
  );
}

// Ring gauge, 0-100.
export function Gauge({ value, title, caption, color, suffix = '%', display }: { value: number; title: string; caption: string; color: string; suffix?: string; display?: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 84 84" className="h-20 w-20 shrink-0 -rotate-90" role="img" aria-label={`${title}: ${display ?? `${value}${suffix}`}`}>
        <circle cx="42" cy="42" r={r} fill="none" stroke="#eef2f7" strokeWidth="9" />
        <circle cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
        <text x="42" y="47" textAnchor="middle" className="rotate-90 fill-slate-900 text-[15px] font-bold" style={{ transformOrigin: '42px 42px' }}>{display ?? `${Math.round(value)}${suffix}`}</text>
      </svg>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="text-xs leading-snug text-slate-500">{caption}</p>
      </div>
    </div>
  );
}

// This period vs the one before, for one metric.
export function CompareChart({ data, k, color }: { data: { day: string; [key: string]: number | string }[]; k: string; color: string }) {
  const half = Math.floor(data.length / 2);
  const rows = data.slice(half).map((d, i) => ({ day: d.day, current: Number(d[k]), previous: Number(data[i]?.[k] ?? 0) }));
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ left: -16, right: 8, top: 8 }}>
          <defs>
            <linearGradient id="cmp-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={20} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => compact.format(v)} />
          <Tooltip contentStyle={tip} />
          <Area isAnimationActive={false} type="monotone" dataKey="current" name="Last 14 days" stroke={color} strokeWidth={2.5} fill="url(#cmp-fill)" />
          <Line isAnimationActive={false} type="monotone" dataKey="previous" name="14 days before" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

const TREE_COLORS = ['#6366f1', '#14b8a6', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#22c55e', '#ef4444'];

type TreeCell = { x?: number; y?: number; width?: number; height?: number; index?: number; name?: string; size?: number; views?: number };
function TreeContent(props: TreeCell) {
  const { x = 0, y = 0, width = 0, height = 0, index = 0, name, size, views } = props;
  if (width <= 0 || height <= 0) return null;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={10} fill={TREE_COLORS[index % TREE_COLORS.length]} stroke="#fff" strokeWidth={3} />
      {width > 70 && height > 40 && (
        <>
          <text x={x + 12} y={y + 22} fill="#fff" fontSize={13} fontWeight={700}>{name}</text>
          <text x={x + 12} y={y + 40} fill="rgba(255,255,255,.85)" fontSize={11}>{nf.format(size ?? 0)} live · {compact.format(views ?? 0)} views</text>
        </>
      )}
    </g>
  );
}

export function CategoryTreemap({ rows }: { rows: { key: string; live: number; views: number }[] }) {
  const data = rows.filter((r) => r.live > 0).map((r) => ({ name: label(r.key), size: r.live, views: r.views }));
  if (!data.length) return <p className="py-10 text-center text-sm text-slate-500">No live ads yet.</p>;
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <Treemap isAnimationActive={false} data={data} dataKey="size" nameKey="name" content={<TreeContent />} />
      </ResponsiveContainer>
    </div>
  );
}

// UAE emirates as tiles, coloured by live ads.
const EMIRATE_ORDER = ['ras_al_khaimah', 'umm_al_quwain', 'fujairah', 'ajman', 'sharjah', 'dubai', 'abudhabi', 'al_ain'];
export function EmirateTiles({ rows }: { rows: { key: string; live: number; views: number; enquiries: number }[] }) {
  const by = new Map(rows.map((r) => [r.key, r]));
  const max = Math.max(1, ...rows.map((r) => r.live));
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {EMIRATE_ORDER.map((k) => {
        const r = by.get(k);
        const live = r?.live ?? 0;
        const a = live ? 0.18 + (live / max) * 0.82 : 0;
        const dark = a > 0.55;
        return (
          <div key={k} className="rounded-xl p-3 ring-1 ring-inset ring-slate-200/70 transition hover:scale-[1.02]" style={{ background: live ? `rgba(79,70,229,${a.toFixed(2)})` : '#f8fafc' }}>
            <p className={`truncate text-xs font-semibold ${dark ? 'text-white' : 'text-slate-700'}`}>{label(k)}</p>
            <p className={`mt-1 text-xl font-bold tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>{nf.format(live)}</p>
            <p className={`text-[11px] ${dark ? 'text-indigo-100' : 'text-slate-500'}`}>{compact.format(r?.views ?? 0)} views · {nf.format(r?.enquiries ?? 0)} enq.</p>
          </div>
        );
      })}
    </div>
  );
}
