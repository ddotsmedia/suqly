'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity, ArrowRight, CircleDollarSign, Clock, Cpu, Database, Eye, Flag, Gauge as GaugeIcon, LayoutGrid, ListChecks, Megaphone,
  MessageCircle, RefreshCw, Scale, ShieldCheck, Sparkles, Star, TrendingUp, UserPlus, Users, Zap,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { ago, label, money, nf } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Btn, Card, ErrorNote, Loading } from '@/components/admin-panel/ui';
import { Funnel, Heatmap } from '@/components/admin-panel/charts';
import { CategoryTreemap, CompareChart, EmirateTiles, Gauge, KpiCard, type Metric } from '@/components/admin-panel/dashboard';

type Pair = { today: number; yesterday: number };
type Row = { key: string; newListings: number; live: number; views: number; avgPrice: number | null; enquiries: number; enquiriesPerAd: number };
type Dashboard = {
  at: string;
  totals: { users: number; liveAds: number; ads: number; views: number; messages: number; featured: number };
  week: Record<'signups' | 'listings' | 'messages' | 'activeUsers' | 'reports' | 'revenue', Metric>;
  spark: { day: string; signups: number; listings: number; messages: number; activeUsers: number; reports: number; revenue: number }[];
  health: { replyRate: number; medianReplyMinutes: number | null; verifiedRate: number; liveRate: number; sellerRate: number; resolveHours: number | null };
  moderation: { pending: number; appeals: number; oldestPending: string | null; resolved7: number };
  categories: Row[];
  emirates: Row[];
  funnel: { seller: { step: string; count: number }[]; buyer: { step: string; count: number }[] };
  topSellers: { id: number; name: string; email: string; enquiries: number; buyers: number; live: number; rating: number | null }[];
  topListings: { id: number; title: string; category: string; price: string; currency: string; views: number; enquiries: number }[];
  heatmap: { dow: number; hour: number; count: number }[];
  today: Record<'signups' | 'listings' | 'messages' | 'reviews' | 'reports', Pair>;
  traffic: { visitorsNow: number; chatOnline: number; requestsPerMin: number; pageViewsPerMin: number; errorRate: number; avgMs: number; startedAt: string };
  feed: { type: string; id: number; at: string; title: string; detail: string; ref: number | null }[];
  dbMs: number;
  system: { database: string; uptimeSeconds: number; node: string; environment: string; memoryMb: number; integrations: Record<string, boolean> };
};

const WIDGETS = [
  ['kpis', 'Key numbers'],
  ['trend', 'Trend vs previous period'],
  ['health', 'Marketplace health'],
  ['categories', 'Categories'],
  ['emirates', 'Emirates'],
  ['moderation', 'Moderation queue'],
  ['activity', 'Latest activity'],
  ['funnel', 'Seller journey'],
  ['leaders', 'Top sellers and ads'],
  ['heatmap', 'Busiest times'],
  ['system', 'System status'],
] as const;
type WidgetId = (typeof WIDGETS)[number][0];
const STORE = 'suqly_admin_hidden_widgets';

const TREND = [
  { k: 'activeUsers', name: 'Active users', color: '#f59e0b' },
  { k: 'signups', name: 'Sign-ups', color: '#6366f1' },
  { k: 'listings', name: 'New ads', color: '#14b8a6' },
  { k: 'messages', name: 'Messages', color: '#ec4899' },
] as const;

const FEED_ICON: Record<string, { icon: React.ComponentType<{ className?: string }>; tone: string; verb: string }> = {
  signup: { icon: UserPlus, tone: 'bg-indigo-100 text-indigo-600', verb: 'joined Suqly' },
  listing: { icon: ListChecks, tone: 'bg-teal-100 text-teal-600', verb: 'posted an ad' },
  message: { icon: MessageCircle, tone: 'bg-pink-100 text-pink-600', verb: 'messaged about' },
  review: { icon: Star, tone: 'bg-amber-100 text-amber-600', verb: 'reviewed' },
  report: { icon: Flag, tone: 'bg-rose-100 text-rose-600', verb: 'was reported' },
};

function greeting(iso: string) {
  const h = Number(new Date(iso).toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Dubai' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function uptime(s: number) {
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

function readHidden(): WidgetId[] {
  try {
    return JSON.parse(localStorage.getItem(STORE) || '[]');
  } catch {
    return [];
  }
}

function HeroChip({ icon: Icon, name, value, pair, pulse }: { icon: React.ComponentType<{ className?: string }>; name: string; value: number; pair?: Pair; pulse?: boolean }) {
  const diff = pair ? pair.today - pair.yesterday : 0;
  return (
    <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-sm">
      <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-indigo-100">
        {pulse ? (
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
        ) : <Icon className="h-3.5 w-3.5" />}
        {name}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-white">{nf.format(value)}</p>
      {pair && <p className="text-[11px] text-indigo-100">{diff === 0 ? 'same as yesterday' : `${diff > 0 ? '+' : ''}${nf.format(diff)} vs this time yesterday`}</p>}
    </div>
  );
}

export default function AdminOverviewPage() {
  const q = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: () => adminFetch<{ data: Dashboard }>('/admin/dashboard').then((r) => r.data), refetchInterval: 60_000 });
  const me = useQuery({ queryKey: ['admin', 'me'], queryFn: () => adminFetch<{ data: { id: number; email: string; role: string } }>('/admin/me').then((r) => r.data) });
  const [trend, setTrend] = useState<(typeof TREND)[number]['k']>('activeUsers');
  const [hidden, setHidden] = useState<WidgetId[]>([]);
  const [customize, setCustomize] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = readHidden();
    if (saved.length) setHidden(saved); // eslint-disable-line react-hooks/set-state-in-effect -- browser-only preference
  }, []);
  useEffect(() => {
    if (!customize) return;
    const close = (e: MouseEvent) => !panel.current?.contains(e.target as Node) && setCustomize(false);
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [customize]);

  const toggle = (id: WidgetId) => {
    const next = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id];
    setHidden(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch { /* private mode: keep for this visit only */ }
  };
  const show = (id: WidgetId) => !hidden.includes(id);

  const d = q.data;
  const t = TREND.find((x) => x.k === trend)!;
  const isAdmin = me.data?.role === 'admin';
  const name = me.data?.email?.split('@')[0] ?? '';
  const oldestHours = useMemo(() => (d?.moderation.oldestPending ? Math.round((new Date(d.at).getTime() - new Date(d.moderation.oldestPending).getTime()) / 3_600_000) : null), [d]);

  return (
    <>
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {d && (
        <div className="space-y-6">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-5 text-white shadow-xl shadow-indigo-900/20 sm:p-7">
            <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,.35) 0, transparent 40%), radial-gradient(circle at 90% 10%, rgba(255,255,255,.25) 0, transparent 35%), radial-gradient(circle at 70% 120%, rgba(255,255,255,.3) 0, transparent 45%)' }} />
            <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="text-sm text-indigo-100">{new Date(d.at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' })}</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{greeting(d.at)}{name ? `, ${name}` : ''}</h1>
                <p className="mt-1 max-w-xl text-sm text-indigo-100">
                  {nf.format(d.totals.users)} people · {nf.format(d.totals.liveAds)} live ads · {nf.format(d.totals.views)} ad views so far · {nf.format(d.totals.featured)} featured now
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <AdminLink href="/reports" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50">
                    <Flag className="h-4 w-4" /> Reports {d.moderation.pending > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-[11px] text-white">{d.moderation.pending}</span>}
                  </AdminLink>
                  <AdminLink href="/appeals" className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/25">
                    <Scale className="h-4 w-4" /> Appeals {d.moderation.appeals > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-[11px]">{d.moderation.appeals}</span>}
                  </AdminLink>
                  <AdminLink href="/featured" className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/25"><Sparkles className="h-4 w-4" /> Feature an ad</AdminLink>
                  {isAdmin && <AdminLink href="/announcements" className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/25"><Megaphone className="h-4 w-4" /> Announce</AdminLink>}
                  <AdminLink href="/live" className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold ring-1 ring-white/25 hover:bg-white/25"><Activity className="h-4 w-4" /> Live</AdminLink>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:w-[560px]">
                <HeroChip icon={Eye} name="Visitors now" value={d.traffic.visitorsNow} pulse />
                <HeroChip icon={UserPlus} name="Sign-ups today" value={d.today.signups.today} pair={d.today.signups} />
                <HeroChip icon={ListChecks} name="Ads today" value={d.today.listings.today} pair={d.today.listings} />
                <HeroChip icon={MessageCircle} name="Messages today" value={d.today.messages.today} pair={d.today.messages} />
              </div>
            </div>
          </section>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">Updated {new Date(d.at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Dubai' })} · refreshes every minute</p>
            <div className="relative flex items-center gap-2" ref={panel}>
              <Btn onClick={() => q.refetch()} busy={q.isFetching} aria-label="Refresh"><RefreshCw className="h-4 w-4" /></Btn>
              <Btn onClick={() => setCustomize((c) => !c)} aria-expanded={customize}><LayoutGrid className="h-4 w-4" /> Customize</Btn>
              {customize && (
                <div className="absolute right-0 top-11 z-30 w-64 rounded-2xl bg-white p-3 shadow-2xl ring-1 ring-slate-200">
                  <p className="px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Show on this page</p>
                  {WIDGETS.map(([id, text]) => (
                    <label key={id} className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
                      <input type="checkbox" checked={show(id)} onChange={() => toggle(id)} className="h-4 w-4 rounded text-indigo-600" /> {text}
                    </label>
                  ))}
                  <button type="button" onClick={() => { setHidden([]); try { localStorage.removeItem(STORE); } catch { /* ignore */ } }} className="mt-1 w-full rounded-lg px-1 py-1.5 text-left text-xs font-semibold text-indigo-600 hover:bg-indigo-50">Show everything</button>
                </div>
              )}
            </div>
          </div>

          {show('kpis') && (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
              <KpiCard title="Active users" value={nf.format(d.week.activeUsers.value)} m={d.week.activeUsers} data={d.spark} k="activeUsers" color="#f59e0b" icon={Zap} />
              <KpiCard title="Sign-ups" value={nf.format(d.week.signups.value)} m={d.week.signups} data={d.spark} k="signups" color="#6366f1" icon={Users} />
              <KpiCard title="New ads" value={nf.format(d.week.listings.value)} m={d.week.listings} data={d.spark} k="listings" color="#14b8a6" icon={ListChecks} />
              <KpiCard title="Messages" value={nf.format(d.week.messages.value)} m={d.week.messages} data={d.spark} k="messages" color="#ec4899" icon={MessageCircle} />
              <KpiCard title="Revenue" value={money(d.week.revenue.value)} m={d.week.revenue} data={d.spark} k="revenue" color="#22c55e" icon={CircleDollarSign} />
              <KpiCard title="Reports" value={nf.format(d.week.reports.value)} m={d.week.reports} data={d.spark} k="reports" color="#ef4444" icon={Flag} invert />
            </div>
          )}

          {(show('trend') || show('health')) && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              {show('trend') && (
                <Card
                  className={show('health') ? 'xl:col-span-2' : 'xl:col-span-3'}
                  title={<span className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-indigo-500" /> Last 14 days vs the 14 before</span>}
                  action={
                    <div className="flex flex-wrap justify-end gap-1" role="group" aria-label="Metric">
                      {TREND.map((x) => (
                        <button key={x.k} type="button" aria-pressed={trend === x.k} onClick={() => setTrend(x.k)} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${trend === x.k ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'}`}>
                          <span className="h-2 w-2 rounded-full" style={{ background: x.color }} /> {x.name}
                        </button>
                      ))}
                    </div>
                  }
                >
                  <CompareChart data={d.spark} k={t.k} color={t.color} />
                </Card>
              )}
              {show('health') && (
                <Card title={<span className="flex items-center gap-2"><GaugeIcon className="h-4 w-4 text-emerald-500" /> Marketplace health</span>}>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                    <Gauge value={d.health.replyRate} title="Seller reply rate" caption={`New enquiries answered (30 days)${d.health.medianReplyMinutes != null ? ` · typical reply ${d.health.medianReplyMinutes} min` : ''}`} color="#22c55e" />
                    <Gauge value={d.health.verifiedRate} title="Verified users" caption="Confirmed email or mobile" color="#6366f1" />
                    <Gauge value={d.health.liveRate} title="Ads live" caption={`${nf.format(d.totals.liveAds)} of ${nf.format(d.totals.ads)} ads are on the site`} color="#14b8a6" />
                    <Gauge
                      value={d.health.resolveHours == null ? 0 : Math.max(0, 100 - (d.health.resolveHours / 48) * 100)}
                      display={d.health.resolveHours == null ? '–' : `${d.health.resolveHours}h`}
                      title="Report handling time"
                      caption="Median time to close a report (30 days). Target under 24 h."
                      color={d.health.resolveHours != null && d.health.resolveHours > 24 ? '#ef4444' : '#f59e0b'}
                    />
                  </div>
                </Card>
              )}
            </div>
          )}

          {(show('categories') || show('emirates')) && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {show('categories') && <Card title="Live ads by category" action={<AdminLink href="/analytics" className="text-xs font-semibold text-indigo-600 hover:underline">Analytics</AdminLink>}><CategoryTreemap rows={d.categories} /></Card>}
              {show('emirates') && <Card title="Live ads by emirate"><EmirateTiles rows={d.emirates} /></Card>}
            </div>
          )}

          {(show('moderation') || show('activity') || show('funnel')) && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {show('moderation') && (
                <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
                  <div className={`px-5 py-4 text-white ${d.moderation.pending ? 'bg-linear-to-r from-rose-500 to-orange-500' : 'bg-linear-to-r from-emerald-500 to-teal-500'}`}>
                    <p className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4" /> Moderation queue</p>
                    <p className="mt-1 text-3xl font-bold tabular-nums">{d.moderation.pending ? nf.format(d.moderation.pending) : 'All clear'}</p>
                    <p className="text-xs text-white/85">{d.moderation.pending ? `open report${d.moderation.pending === 1 ? '' : 's'} · oldest ${oldestHours != null ? `${oldestHours} h` : ''} old` : 'No reports waiting'}</p>
                  </div>
                  <dl className="grid grid-cols-3 divide-x divide-slate-100 text-center">
                    {[
                      ['Appeals', nf.format(d.moderation.appeals)],
                      ['Closed (7d)', nf.format(d.moderation.resolved7)],
                      ['Median', d.health.resolveHours == null ? '–' : `${d.health.resolveHours} h`],
                    ].map(([k, v]) => (
                      <div key={k} className="px-2 py-3"><dt className="text-[11px] text-slate-500">{k}</dt><dd className="text-lg font-bold tabular-nums text-slate-900">{v}</dd></div>
                    ))}
                  </dl>
                  <div className="flex gap-2 border-t border-slate-100 p-4">
                    <AdminLink href="/reports" className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800">Open reports <ArrowRight className="h-4 w-4" /></AdminLink>
                    <AdminLink href="/appeals" className="inline-flex flex-1 items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">Appeals</AdminLink>
                  </div>
                </section>
              )}
              {show('activity') && (
                <Card title={<span className="flex items-center gap-2"><Activity className="h-4 w-4 text-pink-500" /> Latest activity</span>} action={<AdminLink href="/live" className="text-xs font-semibold text-indigo-600 hover:underline">Live view</AdminLink>}>
                  {d.feed.length ? (
                    <ol className="relative -my-1 space-y-3 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-slate-200">
                      {d.feed.map((f) => {
                        const meta = FEED_ICON[f.type] ?? FEED_ICON.listing;
                        const Icon = meta.icon;
                        return (
                          <li key={`${f.type}-${f.id}`} className="relative flex gap-3">
                            <span className={`z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${meta.tone}`}><Icon className="h-3.5 w-3.5" /></span>
                            <p className="min-w-0 flex-1 text-sm leading-snug">
                              <span className="font-medium text-slate-800">{f.title}</span> <span className="text-slate-500">{meta.verb}</span>
                              {(f.type === 'message' || f.type === 'review') && <span className="text-slate-700"> {f.detail}</span>}
                              <span className="block text-[11px] text-slate-400">{ago(f.at)}</span>
                            </p>
                          </li>
                        );
                      })}
                    </ol>
                  ) : <p className="text-sm text-slate-500">Nothing yet.</p>}
                </Card>
              )}
              {show('funnel') && (
                <Card title="Seller journey (30 days)">
                  <Funnel steps={d.funnel.seller} color="#8b5cf6" />
                </Card>
              )}
            </div>
          )}

          {show('leaders') && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card title="Top sellers (enquiries, 30 days)">
                {d.topSellers.length ? (
                  <ol className="-my-1 space-y-2">
                    {d.topSellers.map((s, i) => {
                      const max = d.topSellers[0].enquiries || 1;
                      return (
                        <li key={s.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-slate-200 text-slate-700' : i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <AdminLink href={`/users/${s.id}`} className="block truncate text-sm font-semibold text-slate-800 hover:underline">{s.name || s.email}</AdminLink>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-linear-to-r from-indigo-500 to-fuchsia-500" style={{ width: `${(s.enquiries / max) * 100}%` }} /></div>
                          </div>
                          <span className="text-right text-xs tabular-nums text-slate-500"><b className="text-sm text-slate-900">{nf.format(s.enquiries)}</b><br />{s.live} live{s.rating != null ? ` · ${s.rating}★` : ''}</span>
                        </li>
                      );
                    })}
                  </ol>
                ) : <p className="text-sm text-slate-500">No enquiries yet.</p>}
              </Card>
              <Card title="Most viewed live ads">
                {d.topListings.length ? (
                  <ol className="-my-1 space-y-2">
                    {d.topListings.map((l, i) => (
                      <li key={l.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-teal-400 to-emerald-500 text-sm font-bold text-white">{i + 1}</span>
                        <a href={`${SITE_URL}/listings/${l.id}`} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-800 hover:underline">{l.title}</span>
                          <span className="block truncate text-xs text-slate-500">{label(l.category)} · {money(l.price, l.currency)}</span>
                        </a>
                        <span className="text-right text-xs tabular-nums text-slate-500"><b className="text-sm text-slate-900">{nf.format(l.views)}</b> views<br />{nf.format(l.enquiries)} enquiries</span>
                      </li>
                    ))}
                  </ol>
                ) : <p className="text-sm text-slate-500">No live ads.</p>}
              </Card>
            </div>
          )}

          {show('heatmap') && <Card title="Busiest times, last 30 days (UAE time)"><Heatmap cells={d.heatmap} /></Card>}

          {show('system') && (
            <section className="rounded-2xl bg-slate-900 p-4 text-slate-200 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                <span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${d.system.database === 'connected' ? 'bg-emerald-400' : 'bg-rose-500'}`} /><Database className="h-4 w-4 text-slate-400" /> Database {d.dbMs} ms</span>
                <span className="flex items-center gap-2"><Zap className="h-4 w-4 text-slate-400" /> API {d.traffic.avgMs} ms avg</span>
                <span className="flex items-center gap-2"><Activity className="h-4 w-4 text-slate-400" /> {d.traffic.requestsPerMin}/min · <span className={d.traffic.errorRate > 1 ? 'text-rose-400' : ''}>{d.traffic.errorRate}% errors</span></span>
                <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-slate-400" /> Up {uptime(d.system.uptimeSeconds)}</span>
                <span className="flex items-center gap-2"><Cpu className="h-4 w-4 text-slate-400" /> {d.system.memoryMb} MB</span>
                <span className="ml-auto flex flex-wrap gap-1.5">
                  {Object.entries(d.system.integrations).map(([k, on]) => (
                    <span key={k} className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${on ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/5 text-slate-400'}`}>{label(k.replace(/([A-Z])/g, '_$1').toLowerCase())} {on ? 'on' : 'off'}</span>
                  ))}
                  <AdminLink href="/system" className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/20">Details</AdminLink>
                </span>
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
