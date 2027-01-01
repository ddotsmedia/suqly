'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminFetch } from '@/lib/admin/api';
import { SITE_URL } from '@/lib/site';
import { Btn, Card, Empty, ErrorNote, Loading, PageHeader, Toast } from '@/components/admin-panel/ui';

type TrackLink = { id: number; code: string; name: string; path: string; visits: number; signups: number; ads: number };
const field = 'rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm';

export default function GroupLinksPage() {
  const client = useQueryClient();
  const [name, setName] = useState('');
  const [path, setPath] = useState('/');
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);
  const q = useQuery({ queryKey: ['admin', 'track-links'], queryFn: () => adminFetch<{ data: TrackLink[] }>('/admin/track-links').then((r) => r.data) });
  const done = (m: string) => { setToast({ m }); client.invalidateQueries({ queryKey: ['admin', 'track-links'] }); };
  const fail = (e: unknown) => setToast({ m: (e as Error).message, tone: 'error' });
  const add = useMutation({
    mutationFn: () => adminFetch('/admin/track-links', { method: 'POST', body: JSON.stringify({ name, path }) }),
    onSuccess: () => { setName(''); done('Link created'); },
    onError: fail,
  });
  const remove = useMutation({ mutationFn: (id: number) => adminFetch(`/admin/track-links/${id}`, { method: 'DELETE' }), onSuccess: () => done('Link deleted'), onError: fail });
  const url = (l: TrackLink) => `${SITE_URL}/g/${l.code}`;

  return (
    <>
      <PageHeader title="Group links" description="Give each WhatsApp group its own link and see which groups bring visitors, new members and ads." />
      <Card title="New link" className="mb-6">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <label className="text-sm font-semibold text-slate-700">Group name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required placeholder="e.g. Abu Dhabi Jobs 12" className={`${field} mt-1 block w-64`} />
          </label>
          <label className="text-sm font-semibold text-slate-700">Opens
            <select value={path} onChange={(e) => setPath(e.target.value)} className={`${field} mt-1 block`}>
              <option value="/">Home page</option>
              <option value="/jobs">Jobs</option>
              <option value="/jobs/walk-ins">Walk-in interviews</option>
              <option value="/property/rooms">Rooms and bed spaces</option>
              <option value="/leaving">Leaving UAE sales</option>
              <option value="/sell/new">Post an ad</option>
            </select>
          </label>
          <Btn type="submit" tone="primary" busy={add.isPending}>Create link</Btn>
        </form>
      </Card>
      <Card title="Your links">
        {q.isLoading ? <Loading /> : q.error ? <div className="p-5"><ErrorNote error={q.error} /></div> : !q.data?.length ? (
          <Empty title="No links yet">Create one above and paste it into a group.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500"><tr>{['Group', 'Link', 'Visits', 'New members', 'Ads posted', ''].map((h) => <th key={h} className="px-5 py-2.5">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {q.data.map((l) => (
                  <tr key={l.id}>
                    <td className="px-5 py-3 font-semibold text-slate-800">{l.name}</td>
                    <td className="px-5 py-3 text-slate-600">{url(l)}</td>
                    <td className="px-5 py-3">{l.visits}</td>
                    <td className="px-5 py-3">{l.signups}</td>
                    <td className="px-5 py-3">{l.ads}</td>
                    <td className="flex justify-end gap-2 px-5 py-3">
                      <Btn size="sm" onClick={() => navigator.clipboard?.writeText(url(l)).then(() => setToast({ m: 'Link copied' }), () => setToast({ m: 'Copy the link by hand', tone: 'error' }))}>Copy</Btn>
                      <Btn size="sm" tone="danger" onClick={() => { if (window.confirm(`Delete the link "${l.name}" and its counts?`)) remove.mutate(l.id); }}>Delete</Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
