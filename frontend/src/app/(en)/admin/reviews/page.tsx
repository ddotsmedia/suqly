'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, Trash2 } from 'lucide-react';
import { adminFetch, qs, type Paged } from '@/lib/admin/api';
import { ago } from '@/lib/admin/format';
import { AdminLink, Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Pager, Select, Toast } from '@/components/admin-panel/ui';

type Row = {
  id: number; rating: string | number; comment: string | null; createdAt: string; listingId: number;
  reviewer: { id: number; displayName: string | null } | null; seller: { id: number; displayName: string | null } | null; listing: { id: number; title: string } | null;
};

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-3.5 w-3.5 ${i <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} aria-hidden="true" />)}
    </span>
  );
}

export default function ReviewsAdminPage() {
  const client = useQueryClient();
  const [maxRating, setMaxRating] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<Row | null>(null);
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  const list = useQuery({
    queryKey: ['admin', 'reviews', maxRating, page],
    queryFn: () => adminFetch<Paged<Row>>(`/admin/reviews${qs({ maxRating, page, limit: 20 })}`),
    placeholderData: (prev) => prev,
  });
  const remove = useMutation({
    mutationFn: (id: number) => adminFetch(`/admin/reviews/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setToast({ m: 'Review deleted (a copy is kept in the audit log)' });
      setTarget(null);
      client.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (e) => setToast({ m: (e as Error).message, tone: 'error' }),
  });
  const rows = list.data?.data ?? [];

  return (
    <>
      <PageHeader title="Reviews" description="Newest first. Remove fake, abusive or off-topic reviews." />
      <div className="mb-4">
        <Select label="Rating" value={maxRating} onChange={(v) => { setMaxRating(v); setPage(1); }} options={[['', 'All ratings'], ['1', '1 star only'], ['2', '2 stars or less'], ['3', '3 stars or less']]} />
      </div>
      <Card className="overflow-hidden">
        <div className="-m-5">
          {list.isLoading && <Loading />}
          {list.error && <ErrorNote error={list.error} />}
          {list.data && !rows.length && <Empty title="No reviews" />}
          <ul className="divide-y divide-slate-100">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Stars value={Math.round(Number(r.rating))} />
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">{ago(r.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-800">{r.comment || <span className="italic text-slate-400">No comment</span>}</p>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {r.reviewer ? <AdminLink href={`/users/${r.reviewer.id}`} className="hover:underline">{r.reviewer.displayName || `User #${r.reviewer.id}`}</AdminLink> : 'Deleted user'} reviewed{' '}
                    {r.seller ? <AdminLink href={`/users/${r.seller.id}`} className="hover:underline">{r.seller.displayName || `User #${r.seller.id}`}</AdminLink> : 'a seller'}
                    {r.listing && <> for “{r.listing.title}”</>}
                  </p>
                </div>
                <Btn size="sm" tone="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setTarget(r)}><Trash2 className="h-4 w-4" /> Delete</Btn>
              </li>
            ))}
          </ul>
          {list.data && list.data.total > 0 && <Pager page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />}
        </div>
      </Card>
      <Dialog open={!!target} title="Delete this review?" onClose={() => setTarget(null)}>
        <p className="text-sm text-slate-600">It disappears from the seller’s profile and rating. The text is kept in the audit log.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setTarget(null)}>Cancel</Btn>
          <Btn tone="danger" busy={remove.isPending} onClick={() => target && remove.mutate(target.id)}>Delete review</Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
