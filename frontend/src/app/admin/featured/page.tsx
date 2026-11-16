'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Sparkles } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { label, money, nf, when } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { AdminLink, Badge, Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Pager, Toast } from '@/components/admin-panel/ui';

type Featured = {
  id: number; listingId: number; featuredByAdmin: boolean; featuredAt: string; expiresAt: string; priceTier: string; pricePaid: string; priceCurrency: string; isActive: boolean;
  listing: { id: number; title: string; status: string; price: string; currency: string; category: string; viewCount: number; user?: { id: number; displayName: string | null; email: string } } | null;
};
const TABS = [['active', 'Featured now'], ['ended', 'Ended'], ['all', 'All']] as const;
const DAYS = [3, 7, 14, 30];

function left(iso: string, now: number) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'ended';
  const d = Math.floor(ms / 86_400_000);
  return d >= 1 ? `${d} day${d === 1 ? '' : 's'} left` : `${Math.max(1, Math.round(ms / 3_600_000))} h left`;
}

export default function FeaturedPage() {
  const client = useQueryClient();
  const [state, setState] = useState<(typeof TABS)[number][0]>('active');
  const [page, setPage] = useState(1);
  const [adId, setAdId] = useState('');
  const [days, setDays] = useState(7);
  const [stop, setStop] = useState<Featured | null>(null);
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  const q = useQuery({
    queryKey: ['admin', 'featured', state, page],
    queryFn: () => adminFetch<Paged<Featured>>(`/admin/featured${qs({ state, page, limit: 20 })}`),
    placeholderData: (prev) => prev,
  });

  const done = (m: string) => {
    setToast({ m });
    client.invalidateQueries({ queryKey: ['admin'] });
  };
  const fail = (e: unknown) => setToast({ m: (e as Error).message, tone: 'error' });

  const feature = useMutation({
    mutationFn: ({ id, d }: { id: number; d: number }) => adminFetch(`/admin/featured/${id}`, { method: 'POST', body: JSON.stringify({ days: d }) }),
    onSuccess: (_, v) => { setAdId(''); done(`Ad #${v.id} is featured for ${v.d} days. The seller has been told.`); },
    onError: fail,
  });
  const unfeature = useMutation({
    mutationFn: (id: number) => adminFetch(`/admin/featured/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => { setStop(null); done(`Ad #${id} is no longer featured.`); },
    onError: fail,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = Number(adId.replace(/\D/g, ''));
    if (!id) return setToast({ m: 'Enter the ad number, e.g. 1234.', tone: 'error' });
    feature.mutate({ id, d: days });
  };

  const rows = q.data?.data ?? [];
  const now = q.dataUpdatedAt; // when the list was fetched; keeps render pure
  return (
    <>
      <PageHeader title="Featured ads" description="Featured ads appear first on the home page and in search. Feature any live ad for free, or stop a featured ad early." />

      <Card title="Feature an ad" className="mb-6">
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1">
            <span className="text-sm font-medium text-slate-700">Ad number</span>
            <input value={adId} onChange={(e) => setAdId(e.target.value)} inputMode="numeric" placeholder="e.g. 1234 (shown as #1234 on Listings)" className="mt-1.5 w-full rounded-lg border-0 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500" />
          </label>
          <fieldset>
            <legend className="text-sm font-medium text-slate-700">For</legend>
            <div className="mt-1.5 inline-flex rounded-lg bg-slate-100 p-0.5">
              {DAYS.map((d) => (
                <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${days === d ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>{d} days</button>
              ))}
            </div>
          </fieldset>
          <Btn tone="primary" type="submit" busy={feature.isPending}><Sparkles className="h-4 w-4" /> Feature</Btn>
        </form>
        <p className="mt-2 text-xs text-slate-500">Featuring an ad that is already featured restarts its time from today.</p>
      </Card>

      <div className="mb-4 inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200" role="tablist" aria-label="Featured state">
        {TABS.map(([s, text]) => (
          <button key={s} type="button" role="tab" aria-selected={state === s} onClick={() => { setState(s); setPage(1); }} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${state === s ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
            {text}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="-m-5">
          {q.isLoading && <Loading />}
          {q.error && <ErrorNote error={q.error} />}
          {q.data && !rows.length && <Empty title={state === 'active' ? 'No featured ads right now' : 'Nothing here yet'} />}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Ad</th>
                    <th className="px-4 py-3">Seller</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Views</th>
                    <th className="px-4 py-3">Until</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((f) => {
                    const live = f.isActive && new Date(f.expiresAt).getTime() > now;
                    return (
                      <tr key={f.id} className="hover:bg-slate-50/60">
                        <td className="max-w-sm px-4 py-3">
                          {f.listing ? (
                            <a href={`${SITE_URL}/listings/${f.listing.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-slate-900 hover:underline">
                              <span className="truncate">{f.listing.title}</span> <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                            </a>
                          ) : <span className="text-slate-400">Ad #{f.listingId}</span>}
                          <p className="text-xs text-slate-500">#{f.listingId}{f.listing && <> · {label(f.listing.category)} · {money(f.listing.price, f.listing.currency)}</>}</p>
                        </td>
                        <td className="px-4 py-3">{f.listing?.user ? <AdminLink href={`/users/${f.listing.user.id}`} className="text-slate-700 hover:underline">{f.listing.user.displayName || f.listing.user.email}</AdminLink> : '—'}</td>
                        <td className="px-4 py-3">
                          <Badge value={f.featuredByAdmin ? 'admin' : f.priceTier === 'premium' ? 'active' : 'draft'} text={f.featuredByAdmin ? 'By admin' : f.priceTier === 'premium' ? `Paid ${money(f.pricePaid, f.priceCurrency)}` : 'Free'} />
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">{nf.format(f.listing?.viewCount ?? 0)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {when(f.expiresAt)}
                          <span className={`block text-xs ${live ? 'text-emerald-600' : 'text-slate-400'}`}>{f.isActive ? left(f.expiresAt, now) : 'stopped'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            {f.listing && ['active', 'reserved'].includes(f.listing.status) && (
                              <Btn size="sm" onClick={() => feature.mutate({ id: f.listingId, d: days })}>{live ? `Extend ${days} d` : `Feature ${days} d`}</Btn>
                            )}
                            {live && <Btn size="sm" tone="danger" onClick={() => setStop(f)}>Stop</Btn>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {q.data && q.data.total > 0 && <Pager page={q.data.page} pages={q.data.pages} total={q.data.total} onPage={setPage} />}
        </div>
      </Card>

      <Dialog open={!!stop} title="Stop featuring this ad?" onClose={() => setStop(null)}>
        <p className="text-sm text-slate-600">“{stop?.listing?.title ?? `Ad #${stop?.listingId}`}” stops appearing in featured spots straight away. The ad itself stays live.{stop && !stop.featuredByAdmin && stop.priceTier === 'premium' ? ' The seller paid for this; refunds are handled separately.' : ''}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setStop(null)}>Cancel</Btn>
          <Btn tone="danger" busy={unfeature.isPending} onClick={() => stop && unfeature.mutate(stop.listingId)}>Stop featuring</Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
