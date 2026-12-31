'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, ExternalLink, Undo2, Video } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { SITE_URL as SITE } from '@/lib/site';
import { ago, label, money } from '@/lib/admin/format';
import { AdminLink, Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Pager, Toast } from '@/components/admin-panel/ui';

type Pending = {
  id: number; title: string; description: string; category: string; subcategory: string | null; emirate: string; community: string | null;
  price: string; currency: string; condition: string | null; submittedAt: string; hasVideo: boolean;
  photos: { thumb: string; full: string }[]; photoCount: number; flags: string[];
  seller: { id: number; name: string | null; email: string; joinedAt: string; approvedAds: number } | null;
};

// Common reasons, so sending an ad back takes one tap. The text is shown to the seller.
const QUICK_REASONS = [
  'Please add real photos of the item.',
  'The price looks wrong. Please check it.',
  'This item is not allowed on Suqly.',
  'The title or description is unclear. Please add more detail.',
  'Please remove phone numbers and links from the description.',
  'This looks like a duplicate of another ad.',
];

export default function ApprovalsPage() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number[]>([]);
  const [rejecting, setRejecting] = useState<Pending | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  const me = useQuery({ queryKey: ['admin', 'me'], queryFn: () => adminFetch<{ data: { id: number; role: string } }>('/admin/me').then((r) => r.data) });
  const setting = useQuery({
    queryKey: ['admin', 'settings', 'moderation'],
    queryFn: () => adminFetch<{ data: { approveNewAds: boolean } }>('/admin/settings/moderation').then((r) => r.data),
  });
  const q = useQuery({
    queryKey: ['admin', 'approvals', page],
    queryFn: () => adminFetch<Paged<Pending>>(`/admin/approvals${qs({ page, limit: 20 })}`),
    placeholderData: (prev) => prev,
    refetchInterval: 60_000,
  });

  const done = (m: string) => {
    setToast({ m });
    setSelected([]);
    client.invalidateQueries({ queryKey: ['admin'] });
  };
  const fail = (e: unknown) => setToast({ m: (e as Error).message, tone: 'error' });

  const toggle = useMutation({
    mutationFn: (approveNewAds: boolean) => adminFetch('/admin/settings/moderation', { method: 'PUT', body: JSON.stringify({ approveNewAds }) }),
    onSuccess: (_r, on) => done(on ? 'New ads now wait for approval' : 'New ads now go live straight away'),
    onError: fail,
  });
  const approve = useMutation({
    mutationFn: (ids: number[]) =>
      ids.length === 1
        ? adminFetch(`/admin/approvals/${ids[0]}/approve`, { method: 'POST' }).then(() => ({ done: ids, failed: [] as unknown[] }))
        : adminFetch<{ data: { done: number[]; failed: unknown[] } }>('/admin/approvals/approve', { method: 'POST', body: JSON.stringify({ ids }) }).then((r) => r.data),
    onSuccess: (r) => done(`${r.done.length} ad${r.done.length === 1 ? '' : 's'} approved and live${r.failed.length ? ` · ${r.failed.length} failed` : ''}`),
    onError: fail,
  });
  const reject = useMutation({
    mutationFn: ({ id, why }: { id: number; why: string }) => adminFetch(`/admin/approvals/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason: why }) }),
    onSuccess: () => {
      setRejecting(null);
      setReason('');
      done('Ad sent back to the seller');
    },
    onError: fail,
  });

  const remove = useMutation({
    mutationFn: ({ id, why }: { id: number; why: string }) => adminFetch(`/admin/approvals/${id}/delete`, { method: 'POST', body: JSON.stringify({ reason: why }) }),
    onSuccess: () => {
      setRejecting(null);
      setReason('');
      done('Ad deleted');
    },
    onError: fail,
  });

  const rows = q.data?.data ?? [];
  const on = setting.data?.approveNewAds;
  const isAdmin = me.data?.role === 'admin';
  const allChecked = rows.length > 0 && rows.every((r) => selected.includes(r.id));

  return (
    <>
      <PageHeader title="Ad approvals" description="New ads wait here before they go live. Approve to publish, or send back to the seller with a reason." />

      <Card className="mb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-slate-900">Approve new ads before they go live</p>
            <p className="mt-0.5 text-sm text-slate-500">
              {on === undefined ? 'Loading…' : on
                ? "On. A seller's first post of an ad waits here. Edits to live ads and reposting paused or expired ads don't need approval."
                : 'Off. New ads go live as soon as they are posted.'}
              {!isAdmin && me.data && ' Only admins can change this.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={!!on}
            aria-label="Approve new ads before they go live"
            disabled={!isAdmin || on === undefined || toggle.isPending}
            onClick={() => toggle.mutate(!on)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition disabled:opacity-50 ${on ? 'bg-emerald-600' : 'bg-slate-300'}`}
          >
            <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${on ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </div>
      </Card>

      {selected.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-indigo-50 px-4 py-3 ring-1 ring-indigo-200">
          <span className="text-sm font-semibold text-indigo-900">{selected.length} selected</span>
          <Btn size="sm" tone="success" busy={approve.isPending} onClick={() => approve.mutate(selected)}><CheckCircle2 className="h-4 w-4" /> Approve selected</Btn>
          <Btn size="sm" tone="ghost" onClick={() => setSelected([])}>Clear</Btn>
        </div>
      )}

      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && !rows.length && (
        <Card><Empty title="No ads waiting">{on ? 'New ads will appear here as sellers post them.' : 'Approval is off, so new ads go live straight away.'}</Empty></Card>
      )}

      {rows.length > 0 && (
        <>
          <label className="mb-3 inline-flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={allChecked} onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])} className="h-4 w-4 rounded" />
            Select all on this page
          </label>
          <div className="space-y-4">
            {rows.map((ad) => (
              <Card key={ad.id}>
                <div className="flex gap-4">
                  <input type="checkbox" aria-label={`Select ${ad.title}`} checked={selected.includes(ad.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, ad.id] : s.filter((x) => x !== ad.id)))} className="mt-1 h-4 w-4 shrink-0 rounded" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <a href={`${SITE}/listings/${ad.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-base font-semibold text-slate-900 hover:underline">
                          {ad.title} <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        </a>
                        <p className="mt-0.5 text-sm text-slate-600">
                          <span className="font-semibold text-slate-900">{Number(ad.price) > 0 ? money(ad.price, ad.currency) : 'No price'}</span>
                          {' · '}{label(ad.category)}{ad.subcategory ? ` › ${label(ad.subcategory)}` : ''}
                          {' · '}{[ad.community, label(ad.emirate)].filter(Boolean).join(', ')}
                          {ad.condition && ad.condition !== 'not_specified' ? ` · ${label(ad.condition)}` : ''}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">#{ad.id} · submitted {ago(ad.submittedAt)}</p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Btn size="sm" tone="success" busy={approve.isPending && approve.variables?.length === 1 && approve.variables[0] === ad.id} onClick={() => approve.mutate([ad.id])}>
                          <CheckCircle2 className="h-4 w-4" /> Approve
                        </Btn>
                        <Btn size="sm" tone="outline" onClick={() => { setRejecting(ad); setReason(''); setConfirmDelete(false); }}>
                          <Undo2 className="h-4 w-4" /> Send back
                        </Btn>
                      </div>
                    </div>

                    {ad.flags.length > 0 && (
                      <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Automatic check: {ad.flags.join('; ')}</span>
                      </div>
                    )}

                    {ad.photos.length > 0 ? (
                      <div className="mt-3 flex gap-2 overflow-x-auto">
                        {ad.photos.map((p, i) => (
                          <a key={p.full} href={p.full} target="_blank" rel="noopener noreferrer" className="shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.thumb || p.full} alt={`Photo ${i + 1} of ${ad.title}`} loading="lazy" className="h-24 w-24 rounded-lg object-cover ring-1 ring-slate-200" />
                          </a>
                        ))}
                        {ad.photoCount > ad.photos.length && <span className="flex h-24 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500">+{ad.photoCount - ad.photos.length}</span>}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-slate-400">No photos</p>
                    )}
                    {ad.hasVideo && <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500"><Video className="h-3.5 w-3.5" /> Has a video (open the ad to watch)</p>}

                    {ad.description && <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm text-slate-700">{ad.description}</p>}

                    {ad.seller && (
                      <p className="mt-3 text-xs text-slate-500">
                        Seller: <AdminLink href={`/users/${ad.seller.id}`} className="font-medium text-indigo-600 hover:underline">{ad.seller.name || ad.seller.email}</AdminLink>
                        {' · '}joined {ago(ad.seller.joinedAt)}
                        {' · '}{ad.seller.approvedAds ? `${ad.seller.approvedAds} ad${ad.seller.approvedAds === 1 ? '' : 's'} published before` : 'first ad'}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          {q.data && q.data.pages > 1 && <Card className="mt-4"><div className="-m-5"><Pager page={q.data.page} pages={q.data.pages} total={q.data.total} onPage={setPage} /></div></Card>}
        </>
      )}

      <Dialog open={!!rejecting} title="Send the ad back?" onClose={() => setRejecting(null)}>
        <p className="text-sm text-slate-600">&ldquo;{rejecting?.title}&rdquo; returns to the seller&apos;s drafts. They see your reason, can fix the ad and post it again.</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {QUICK_REASONS.map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} className={`rounded-full px-2.5 py-1 text-xs ring-1 ${reason === r ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'}`}>
              {r}
            </button>
          ))}
        </div>
        <label className="mt-4 block">
          <span className="text-sm font-medium text-slate-700">Reason shown to the seller{isAdmin && ' (optional when deleting)'}</span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value.slice(0, 500))} rows={3} className="mt-1.5 w-full rounded-lg border-0 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500" />
        </label>
        {confirmDelete && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 ring-1 ring-rose-200">This permanently deletes the ad and its photos. It cannot be undone.</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {isAdmin && (
            <div className="mr-auto">
              <Btn tone={confirmDelete ? 'danger' : 'outline'} busy={remove.isPending} onClick={() => (confirmDelete ? rejecting && remove.mutate({ id: rejecting.id, why: reason.trim() }) : setConfirmDelete(true))}>
                {confirmDelete ? 'Yes, delete permanently' : 'Delete ad'}
              </Btn>
            </div>
          )}
          <Btn tone="ghost" onClick={() => setRejecting(null)}>Cancel</Btn>
          <Btn tone="danger" busy={reject.isPending} disabled={!reason.trim()} onClick={() => rejecting && reject.mutate({ id: rejecting.id, why: reason.trim() })}>Send back</Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
