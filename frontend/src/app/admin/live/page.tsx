'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, Eye, Flag, Gauge, ListChecks, MessageCircle, Minus, Pause, Play, ShieldCheck, Star, UserPlus, Users, Wifi } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { ago, nf } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Btn, Card, Empty, ErrorNote, Loading, PageHeader, Stat } from '@/components/admin-panel/ui';
import { MinuteChart, StackedMinutes } from '@/components/admin-panel/charts';

type Pair = { today: number; yesterday: number };
type FeedItem = { type: 'signup' | 'listing' | 'message' | 'review' | 'report' | 'admin'; id: number; at: string; title: string; detail: string; ref: number | null };
type Live = {
  at: string;
  today: Record<'signups' | 'listings' | 'messages' | 'reviews' | 'reports', Pair>;
  pendingReports: number;
  traffic: { startedAt: string; visitorsNow: number; chatOnline: number; requestsPerMin: number; pageViewsPerMin: number; errorRate: number; avgMs: number; pageViews30m: number; topPages: { path: string; views: number }[] };
  activity: { minute: string; requests: number; errors: number; pageViews: number; avgMs: number; signups: number; listings: number; messages: number }[];
  feed: FeedItem[];
};

const FEED: Record<FeedItem['type'], { name: string; icon: React.ComponentType<{ className?: string }>; tone: string; verb: string }> = {
  signup: { name: 'Sign-ups', icon: UserPlus, tone: 'bg-indigo-50 text-indigo-600', verb: 'joined' },
  listing: { name: 'Ads', icon: ListChecks, tone: 'bg-teal-50 text-teal-600', verb: 'new ad' },
  message: { name: 'Messages', icon: MessageCircle, tone: 'bg-pink-50 text-pink-600', verb: 'sent a message about' },
  review: { name: 'Reviews', icon: Star, tone: 'bg-amber-50 text-amber-600', verb: 'reviewed' },
  report: { name: 'Reports', icon: Flag, tone: 'bg-rose-50 text-rose-600', verb: 'reported' },
  admin: { name: 'Admin', icon: ShieldCheck, tone: 'bg-slate-100 text-slate-600', verb: '' },
};

function Delta({ pair, invert = false }: { pair: Pair; invert?: boolean }) {
  const diff = pair.today - pair.yesterday;
  if (!diff) return <span className="inline-flex items-center gap-0.5 text-slate-400"><Minus className="h-3 w-3" aria-hidden="true" /> same as yesterday</span>;
  const good = invert ? diff < 0 : diff > 0;
  const Icon = diff > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 font-medium ${good ? 'text-emerald-600' : 'text-rose-600'}`}>
      <Icon className="h-3 w-3" aria-hidden="true" /> {diff > 0 ? '+' : ''}{nf.format(diff)} vs this time yesterday
    </span>
  );
}

function FeedRow({ item, fresh }: { item: FeedItem; fresh: boolean }) {
  const meta = FEED[item.type];
  const Icon = meta.icon;
  const body = (
    <>
      <span className="font-medium text-slate-800">{item.title || '—'}</span>{' '}
      {item.type === 'admin' ? <span className="text-slate-500">{item.detail}</span> : (
        <>
          <span className="text-slate-500">{meta.verb}</span>{' '}
          {item.type !== 'signup' && item.type !== 'listing' && <span className="text-slate-700">{item.detail}</span>}
          {item.type === 'listing' && <span className="block truncate text-xs text-slate-500">{item.detail}</span>}
        </>
      )}
    </>
  );
  const link =
    item.type === 'signup' ? <AdminLink href={`/users/${item.ref}`} className="hover:underline">{body}</AdminLink>
    : item.type === 'report' ? <AdminLink href="/reports" className="hover:underline">{body}</AdminLink>
    : item.type === 'admin' ? <AdminLink href="/audit" className="hover:underline">{body}</AdminLink>
    : <a href={`${SITE_URL}/listings/${item.ref}`} target="_blank" rel="noopener noreferrer" className="hover:underline">{body}</a>;
  return (
    <li className={`flex items-start gap-3 px-5 py-2.5 transition-colors duration-1000 ${fresh ? 'bg-emerald-50' : ''}`}>
      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${meta.tone}`}><Icon className="h-3.5 w-3.5" aria-hidden="true" /></span>
      <p className="min-w-0 flex-1 text-sm leading-snug">{link}</p>
      <time dateTime={item.at} className="w-16 shrink-0 text-right text-xs text-slate-400">{ago(item.at)}</time>
    </li>
  );
}

export default function LivePage() {
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState<'all' | FeedItem['type']>('all');
  const q = useQuery({
    queryKey: ['admin', 'live'],
    queryFn: () => adminFetch<{ data: Live }>('/admin/live').then((r) => r.data),
    refetchInterval: paused ? false : 5_000,
  });

  // Highlight feed items that arrived since the previous refresh.
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!q.data) return;
    const keys = q.data.feed.map((f) => `${f.type}-${f.id}`);
    const next = seen.current ? new Set(keys.filter((k) => !seen.current!.has(k))) : new Set<string>();
    seen.current = new Set(keys);
    setFresh(next);
    if (!next.size) return;
    const t = setTimeout(() => setFresh(new Set()), 4000);
    return () => clearTimeout(t);
  }, [q.data]);

  const feed = useMemo(() => (q.data?.feed ?? []).filter((f) => (filter === 'all' ? f.type !== 'admin' : f.type === filter)), [q.data, filter]);
  const d = q.data;
  const maxPage = Math.max(1, ...(d?.traffic.topPages.map((p) => p.views) ?? [1]));

  return (
    <>
      <PageHeader
        title="Live"
        description="What is happening on Suqly right now. Updates every 5 seconds."
        actions={
          <>
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${paused ? 'bg-slate-50 text-slate-500 ring-slate-200' : 'bg-emerald-50 text-emerald-700 ring-emerald-200'}`} aria-live="polite">
              <span className="relative flex h-2 w-2">
                {!paused && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${paused ? 'bg-slate-400' : 'bg-emerald-500'}`} />
              </span>
              {paused ? 'Paused' : d ? `Live · ${new Date(d.at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Dubai' })}` : 'Connecting…'}
            </span>
            <Btn onClick={() => setPaused((p) => !p)}>{paused ? <><Play className="h-4 w-4" /> Resume</> : <><Pause className="h-4 w-4" /> Pause</>}</Btn>
          </>
        }
      />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {d && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat label="Visitors now" value={nf.format(d.traffic.visitorsNow)} hint="Browsers active in the last 5 min" icon={Users} tone="from-emerald-500 to-teal-500" />
            <Stat label="Signed in to chat" value={nf.format(d.traffic.chatOnline)} hint="Users with chat open" icon={Wifi} tone="from-pink-500 to-fuchsia-500" />
            <Stat label="Page views / min" value={d.traffic.pageViewsPerMin} hint={`${nf.format(d.traffic.pageViews30m)} in the last 30 min`} icon={Eye} />
            <Stat
              label="API requests / min"
              value={d.traffic.requestsPerMin}
              hint={<>{d.traffic.avgMs} ms average · <span className={d.traffic.errorRate > 1 ? 'font-semibold text-rose-600' : ''}>{d.traffic.errorRate}% errors</span></>}
              icon={Gauge}
              tone={d.traffic.errorRate > 1 ? 'from-rose-500 to-red-500' : 'from-sky-500 to-indigo-500'}
            />
          </div>

          <Card title="Today so far (UAE time)">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {([
                ['signups', 'Sign-ups', false],
                ['listings', 'New ads', false],
                ['messages', 'Messages', false],
                ['reviews', 'Reviews', false],
                ['reports', 'Reports', true],
              ] as const).map(([k, name, invert]) => (
                <div key={k} className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs font-medium text-slate-500">{name}</dt>
                  <dd className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{nf.format(d.today[k].today)}</dd>
                  <dd className="mt-0.5 text-[11px]"><Delta pair={d.today[k]} invert={invert} /></dd>
                </div>
              ))}
            </dl>
            {d.pendingReports > 0 && (
              <AdminLink href="/reports" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-rose-600 hover:underline">
                <Flag className="h-4 w-4" aria-hidden="true" /> {d.pendingReports} report{d.pendingReports === 1 ? '' : 's'} waiting for review
              </AdminLink>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Traffic, last 60 minutes">
              <MinuteChart data={d.activity} series={[{ key: 'pageViews', name: 'Page views', color: '#6366f1' }, { key: 'requests', name: 'API requests', color: '#0ea5e9' }, { key: 'errors', name: 'Errors', color: '#ef4444' }]} />
            </Card>
            <Card title="Marketplace activity, last 60 minutes">
              <StackedMinutes data={d.activity} />
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="min-w-0 rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 lg:col-span-2">
              <header className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-sm font-semibold text-slate-800">Activity feed</h2>
                <div className="-mx-1 flex gap-1 overflow-x-auto px-1" role="group" aria-label="Filter activity">
                  {(['all', 'signup', 'listing', 'message', 'review', 'report', 'admin'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={filter === k}
                      onClick={() => setFilter(k)}
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${filter === k ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      {k === 'all' ? 'Marketplace' : FEED[k].name}
                    </button>
                  ))}
                </div>
              </header>
              {feed.length ? (
                <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto">
                  {feed.map((f) => <FeedRow key={`${f.type}-${f.id}`} item={f} fresh={fresh.has(`${f.type}-${f.id}`)} />)}
                </ul>
              ) : (
                <Empty title="Nothing yet">New activity appears here as it happens.</Empty>
              )}
            </section>

            <Card title="Top pages, last 30 minutes" className="min-w-0">
              {d.traffic.topPages.length ? (
                <ol className="space-y-2.5">
                  {d.traffic.topPages.map((p) => (
                    <li key={p.path}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate font-mono text-xs text-slate-700" title={p.path}>{p.path}</span>
                        <span className="tabular-nums font-semibold text-slate-900">{nf.format(p.views)}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-indigo-500" style={{ width: `${(p.views / maxPage) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-slate-500">No page views in the last 30 minutes.</p>
              )}
              <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                Traffic counters are kept in memory (no cookies, nothing stored) and restart with the API — last restart {ago(d.traffic.startedAt)}.
              </p>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
