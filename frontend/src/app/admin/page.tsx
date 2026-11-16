'use client';

import { useQuery } from '@tanstack/react-query';
import { Flag, ListChecks, MessageCircle, RefreshCw, Star, UserPlus, Users } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { ago, label, money, nf } from '@/lib/admin/format';
import { AdminLink, Badge, Btn, Card, ErrorNote, Loading, PageHeader, Stat } from '@/components/admin-panel/ui';
import { ActivityChart, BarList, Donut } from '@/components/admin-panel/charts';

type Overview = {
  kpis: Record<'users' | 'users7' | 'users30' | 'listings' | 'listings7' | 'pendingReports' | 'reviews' | 'messages7', number>;
  series: { day: string; signups: number; listings: number; messages: number }[];
  byStatus: { key: string; count: number }[];
  byCategory: { key: string; count: number }[];
  byEmirate: { key: string; count: number }[];
  recentUsers: { id: number; displayName: string | null; email: string; role: string; createdAt: string }[];
  recentListings: { id: number; title: string; status: string; category: string; price: string; currency: string; createdAt: string }[];
};

export default function AdminOverviewPage() {
  const q = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => adminFetch<{ data: Overview }>('/admin/overview').then((r) => r.data),
    refetchInterval: 60_000,
  });

  return (
    <>
      <PageHeader
        title="Overview"
        description="Live numbers from the marketplace. Refreshes every minute."
        actions={<Btn onClick={() => q.refetch()} busy={q.isFetching} aria-label="Refresh"><RefreshCw className="h-4 w-4" /> Refresh</Btn>}
      />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat label="Users" value={nf.format(q.data.kpis.users)} hint={`+${nf.format(q.data.kpis.users7)} this week · +${nf.format(q.data.kpis.users30)} in 30 days`} icon={Users} />
            <Stat label="Listings" value={nf.format(q.data.kpis.listings)} hint={`+${nf.format(q.data.kpis.listings7)} this week`} icon={ListChecks} tone="from-teal-500 to-emerald-500" />
            <Stat
              label="Open reports"
              value={<AdminLink href="/reports" className="hover:underline">{nf.format(q.data.kpis.pendingReports)}</AdminLink>}
              hint={q.data.kpis.pendingReports ? 'Waiting for review' : 'Queue is clear'}
              icon={Flag}
              tone={q.data.kpis.pendingReports ? 'from-rose-500 to-orange-500' : 'from-slate-400 to-slate-500'}
            />
            <Stat label="Messages (7 days)" value={nf.format(q.data.kpis.messages7)} hint={`${nf.format(q.data.kpis.reviews)} reviews in total`} icon={MessageCircle} tone="from-pink-500 to-fuchsia-500" />
          </div>

          <Card title="Activity, last 30 days">
            <ActivityChart data={q.data.series} />
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Ads by status"><Donut data={q.data.byStatus} /></Card>
            <Card title="Live ads by category"><BarList data={q.data.byCategory} /></Card>
            <Card title="Live ads by emirate"><BarList data={q.data.byEmirate} /></Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Newest users" action={<AdminLink href="/users" className="text-xs font-semibold text-indigo-600 hover:underline">All users</AdminLink>}>
              <ul className="-my-2 divide-y divide-slate-100">
                {q.data.recentUsers.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600"><UserPlus className="h-4 w-4" aria-hidden="true" /></span>
                    <AdminLink href={`/users/${u.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-800 hover:underline">{u.displayName || u.email}</span>
                      <span className="block truncate text-xs text-slate-500">{u.email}</span>
                    </AdminLink>
                    <Badge value={u.role} />
                    <span className="w-16 text-right text-xs text-slate-400">{ago(u.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Newest ads" action={<AdminLink href="/listings" className="text-xs font-semibold text-indigo-600 hover:underline">All listings</AdminLink>}>
              <ul className="-my-2 divide-y divide-slate-100">
                {q.data.recentListings.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-600"><Star className="h-4 w-4" aria-hidden="true" /></span>
                    <AdminLink href={`/listings?q=${l.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-800 hover:underline">{l.title}</span>
                      <span className="block truncate text-xs text-slate-500">{label(l.category)} · {money(l.price, l.currency)}</span>
                    </AdminLink>
                    <Badge value={l.status} />
                    <span className="w-16 text-right text-xs text-slate-400">{ago(l.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
