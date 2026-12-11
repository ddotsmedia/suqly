'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Send } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';
import { ago, nf } from '@/lib/admin/format';
import { Btn, Card, Dialog, Empty, ErrorNote, Loading, PageHeader, Toast } from '@/components/admin-panel/ui';

type Audience = 'all' | 'sellers' | 'buyers' | 'user';
type Data = {
  audience: Record<'all' | 'sellers' | 'buyers', number>;
  history: { id: number; at: string; audience: Audience; email?: string; title: string; message: string; sent: number }[];
};
const AUDIENCES: { key: Audience; name: string; hint: string }[] = [
  { key: 'all', name: 'Everyone', hint: 'All accounts' },
  { key: 'sellers', name: 'Sellers', hint: 'People with a live ad' },
  { key: 'buyers', name: 'Buyers', hint: 'People who never posted an ad' },
  { key: 'user', name: 'One person', hint: 'By email' },
];
const field = 'mt-1.5 w-full rounded-lg border-0 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500';

export default function AnnouncementsPage() {
  const client = useQueryClient();
  const [audience, setAudience] = useState<Audience>('all');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState<{ m: string; tone?: 'error' } | null>(null);

  const q = useQuery({ queryKey: ['admin', 'announcements'], queryFn: () => adminFetch<{ data: Data }>('/admin/announcements').then((r) => r.data) });
  const send = useMutation({
    mutationFn: () => adminFetch<{ data: { sent: number } }>('/admin/announcements', { method: 'POST', body: JSON.stringify({ audience, email, title, message }) }).then((r) => r.data),
    onSuccess: (r) => {
      setToast({ m: `Sent to ${nf.format(r.sent)} ${r.sent === 1 ? 'person' : 'people'}.` });
      setConfirm(false);
      setTitle('');
      setMessage('');
      setEmail('');
      client.invalidateQueries({ queryKey: ['admin', 'announcements'] });
    },
    onError: (e) => { setConfirm(false); setToast({ m: (e as Error).message, tone: 'error' }); },
  });

  const count = audience === 'user' ? 1 : q.data?.audience[audience] ?? 0;
  const problem =
    audience === 'user' && !/^\S+@\S+\.\S+$/.test(email.trim()) ? 'Enter the person’s email.'
    : title.trim().length < 3 ? 'Add a title (at least 3 characters).'
    : message.trim().length < 5 ? 'Add a message (at least 5 characters).'
    : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (problem) return setToast({ m: problem, tone: 'error' });
    setConfirm(true);
  };

  return (
    <>
      <PageHeader title="Announcements" description="Send a notification to people on Suqly. It appears on their Notifications page (suqly.com/notifications)." />
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Card title="New announcement" className="lg:col-span-3">
            <form onSubmit={submit} noValidate className="space-y-4">
              <fieldset>
                <legend className="text-sm font-medium text-slate-700">Send to</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {AUDIENCES.map((a) => (
                    <button
                      key={a.key}
                      type="button"
                      aria-pressed={audience === a.key}
                      onClick={() => setAudience(a.key)}
                      className={`rounded-xl p-3 text-left ring-1 transition ${audience === a.key ? 'bg-indigo-50 ring-2 ring-indigo-500' : 'bg-white ring-slate-200 hover:bg-slate-50'}`}
                    >
                      <span className="block text-sm font-semibold text-slate-900">{a.name}</span>
                      <span className="block text-xs text-slate-500">{a.key === 'user' ? a.hint : `${nf.format(q.data.audience[a.key])} people`}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              {audience === 'user' && (
                <label className="block text-sm font-medium text-slate-700">
                  Email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={field} />
                </label>
              )}
              <label className="block text-sm font-medium text-slate-700">
                Title
                <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Feature your ad free this weekend" className={field} />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Message
                <textarea value={message} maxLength={1000} rows={5} onChange={(e) => setMessage(e.target.value)} placeholder="What do you want to tell them?" className={field} />
                <span className="mt-1 block text-right text-xs font-normal text-slate-400">{message.length}/1000</span>
              </label>
              <Btn tone="primary" type="submit"><Send className="h-4 w-4" /> Review and send</Btn>
            </form>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            <Card title="Preview">
              <div className="rounded-xl border border-blue-300 bg-white p-4">
                <div className="flex justify-between gap-4">
                  <p className="font-semibold text-gray-900">{title || 'Your title'}</p>
                  <span className="whitespace-nowrap text-xs text-gray-500">now</span>
                </div>
                <p className="mt-1 whitespace-pre-line text-sm text-gray-600">{message || 'Your message appears here.'}</p>
              </div>
              <p className="mt-2 text-xs text-slate-500">How it looks on the Notifications page.</p>
            </Card>
            <Card title="Sent before">
              {q.data.history.length ? (
                <ul className="-my-2 divide-y divide-slate-100">
                  {q.data.history.map((h) => (
                    <li key={h.id} className="flex gap-3 py-2.5">
                      <Bell className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">{h.title}</p>
                        <p className="text-xs text-slate-500">
                          {h.audience === 'user' ? h.email : AUDIENCES.find((a) => a.key === h.audience)?.name} · {nf.format(h.sent)} sent · {ago(h.at)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <Empty title="No announcements yet" />}
            </Card>
          </div>
        </div>
      )}

      <Dialog open={confirm} title="Send this announcement?" onClose={() => setConfirm(false)}>
        <p className="text-sm text-slate-600">
          “{title}” goes to <b>{audience === 'user' ? email : `${nf.format(count)} ${AUDIENCES.find((a) => a.key === audience)?.name.toLowerCase()}`}</b>. It can’t be unsent.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn tone="ghost" onClick={() => setConfirm(false)}>Cancel</Btn>
          <Btn tone="primary" busy={send.isPending} onClick={() => send.mutate()}><Send className="h-4 w-4" /> Send</Btn>
        </div>
      </Dialog>
      {toast && <Toast message={toast.m} tone={toast.tone} onDone={() => setToast(null)} />}
    </>
  );
}
