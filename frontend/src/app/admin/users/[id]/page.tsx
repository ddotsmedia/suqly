'use client';

import { use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Flag, ListChecks, MessageCircle, Star } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { ago, label, money, when } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Badge, Btn, Card, Dialog, ErrorNote, Loading, Select, Stat, Toast } from '@/components/admin-panel/ui';

type Detail = {
  user: { id: number; username: string; displayName: string | null; email: string; phone: string | null; role: string; emailVerified: boolean; phoneVerified: boolean; idVerified: boolean; sellerBio: string | null; createdAt: string };
  listings: { id: number; title: string; status: string; category: string; price: string; currency: string; createdAt: string; viewCount: number }[];
  stats: { listingCount: number; reportsAgainst: number; reviewsReceived: number; reviewsGiven: number; messagesSent: number };
};

export default function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const client = useQueryClient();
  const [role, setRole] = useState('');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);
  const me = useQuery({ queryKey: ['admin', 'me'], queryFn: () => adminFetch<{ data: { id: number; role: string } }>('/admin/me').then((r) => r.data) });
  const q = useQuery({ queryKey: ['admin', 'user', id], queryFn: () => adminFetch<{ data: Detail }>(`/admin/users/${encodeURIComponent(id)}`).then((r) => r.data) });

  const save = useMutation({
    mutationFn: () => adminFetch(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
    onSuccess: () => {
      setToast({ m: `Role changed to ${label(role)}` });
      setRole('');
      client.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });

  const canEditRole = me.data?.role === 'admin' && q.data && me.data.id !== q.data.user.id;

  return (
    <>
      <AdminLink href="/users" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Users
      </AdminLink>
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && (
        <div className="space-y-6">
          <div className="flex flex-col gap-4 rounded-2xl bg-linear-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-xl font-bold ring-1 ring-white/20">
                {(q.data.user.displayName || q.data.user.email || '?').slice(0, 1).toUpperCase()}
              </span>
              <div>
                <h1 className="text-xl font-bold">{q.data.user.displayName || '(no name)'}</h1>
                <p className="text-sm text-indigo-200">#{q.data.user.id} · {q.data.user.email} · {q.data.user.phone || 'no phone'}</p>
                <p className="mt-1 text-xs text-indigo-300">Joined {when(q.data.user.createdAt)}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge value={q.data.user.role} />
              {q.data.user.emailVerified && <Badge value="approved" text="Email verified" />}
              {q.data.user.phoneVerified && <Badge value="approved" text="Phone verified" />}
              <a href={`${SITE_URL}/stores/${q.data.user.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20">
                Public profile <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Stat label="Ads" value={q.data.stats.listingCount} icon={ListChecks} tone="from-teal-500 to-emerald-500" />
            <Stat label="Reports on their ads" value={q.data.stats.reportsAgainst} icon={Flag} tone={q.data.stats.reportsAgainst ? 'from-rose-500 to-orange-500' : 'from-slate-400 to-slate-500'} />
            <Stat label="Reviews received" value={q.data.stats.reviewsReceived} hint={`${q.data.stats.reviewsGiven} given`} icon={Star} tone="from-amber-500 to-orange-500" />
            <Stat label="Messages sent" value={q.data.stats.messagesSent} icon={MessageCircle} tone="from-pink-500 to-fuchsia-500" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card title={`Ads (latest ${q.data.listings.length} of ${q.data.stats.listingCount})`} className="lg:col-span-2">
              {q.data.listings.length ? (
                <ul className="-my-2 divide-y divide-slate-100">
                  {q.data.listings.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 py-2.5">
                      <a href={`${SITE_URL}/listings/${l.id}`} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-800 hover:underline">{l.title}</span>
                        <span className="block text-xs text-slate-500">#{l.id} · {label(l.category)} · {money(l.price, l.currency)} · {l.viewCount} views</span>
                      </a>
                      <Badge value={l.status} />
                      <span className="w-16 text-right text-xs text-slate-400">{ago(l.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No ads.</p>
              )}
            </Card>
            <Card title="Role">
              <p className="text-sm text-slate-600">Current role: <Badge value={q.data.user.role} /></p>
              {canEditRole ? (
                <div className="mt-4 space-y-3">
                  <Select label="New role" value={role} onChange={setRole} options={[['', 'Choose a role…'], ...['buyer', 'seller', 'merchant', 'moderator', 'admin'].filter((r) => r !== q.data!.user.role).map((r) => [r, label(r)] as [string, string])]} />
                  <p className="text-xs text-slate-500">Moderators can handle reports, listings and reviews. Admins can also change roles.</p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500">{me.data?.id === q.data.user.id ? 'You cannot change your own role.' : 'Only admins can change roles.'}</p>
              )}
            </Card>
          </div>
        </div>
      )}
      <Dialog open={!!role} title="Change role?" onClose={() => setRole('')}>
        <p className="text-sm text-slate-600">
          {q.data?.user.email} becomes <b>{label(role)}</b>.{' '}
          {(role === 'admin' || role === 'moderator') && 'They will be able to sign in to this panel.'}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setRole('')}>Cancel</Btn>
          <Btn tone="primary" busy={save.isPending} onClick={() => save.mutate()}>Change role</Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
