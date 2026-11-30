'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { timeAgo } from '@/lib/site';

type Q = { id: number; question: string; answer: string | null; answeredAt: string | null; createdAt: string; asker: string; mine: boolean };

// Public questions and answers on an ad: buyers ask once, the seller answers for everyone.
export default function ListingQuestions({ listingId, live }: { listingId: number; live: boolean }) {
  const [items, setItems] = useState<Q[] | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [text, setText] = useState('');
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function load() {
    try {
      const r = await apiCall(`/listings/${listingId}/questions`);
      setItems(r.data ?? []);
      setIsOwner(!!r.isOwner);
    } catch {
      setItems([]);
    }
  }

  useEffect(() => {
    setSignedIn(!!localStorage.getItem('auth_token')); // eslint-disable-line react-hooks/set-state-in-effect -- read once from storage
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per ad
  }, [listingId]);

  async function ask(e: FormEvent) {
    e.preventDefault();
    if (text.trim().length < 5) return setNote({ ok: false, text: 'Write your question in at least 5 characters.' });
    setBusy(true);
    setNote(null);
    try {
      await apiCall(`/listings/${listingId}/questions`, { method: 'POST', body: JSON.stringify({ question: text }) });
      setText('');
      setNote({ ok: true, text: 'Sent. The answer will appear here for everyone, and we will notify you.' });
      await load();
    } catch (err) {
      setNote({ ok: false, text: (err as Error).message || 'Could not send. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  async function answer(id: number) {
    const a = (answers[id] ?? '').trim();
    if (!a) return;
    setBusy(true);
    try {
      await apiCall(`/questions/${id}/answer`, { method: 'POST', body: JSON.stringify({ answer: a }) });
      setAnswers((x) => ({ ...x, [id]: '' }));
      await load();
    } catch (err) {
      setNote({ ok: false, text: (err as Error).message || 'Could not save the answer.' });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Remove this question?')) return;
    await apiCall(`/questions/${id}`, { method: 'DELETE' }).catch(() => null);
    await load();
  }

  if (items === null) return null;
  if (!items.length && !live) return null;

  return (
    <section className="md:col-span-3 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:p-6" aria-labelledby="qa-heading">
      <h2 id="qa-heading" className="mb-3 flex items-center gap-2 text-xl font-semibold"><MessageCircleQuestion className="h-5 w-5 text-indigo-600" aria-hidden="true" /> Questions{items.length ? ` (${items.length})` : ''}</h2>
      {items.length === 0 && <p className="text-sm text-gray-600">No questions yet.{!isOwner && live ? ' Ask something every buyer would want to know.' : ''}</p>}
      <ul className="space-y-3">
        {items.map((q) => (
          <li key={q.id} className="rounded-xl bg-gray-50 p-4">
            <p className="font-medium text-gray-900">Q: {q.question}</p>
            <p className="text-xs text-gray-500">{q.asker} · {timeAgo(q.createdAt)}</p>
            {q.answer ? (
              <p className="mt-2 border-l-2 border-indigo-300 pl-3 text-gray-700"><b>Seller:</b> {q.answer}</p>
            ) : isOwner ? (
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input aria-label={`Answer to: ${q.question}`} value={answers[q.id] ?? ''} onChange={(e) => setAnswers((x) => ({ ...x, [q.id]: e.target.value }))} maxLength={500} placeholder="Answer for everyone" className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                <button type="button" disabled={busy} onClick={() => answer(q.id)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Answer</button>
              </div>
            ) : (
              <p className="mt-1 text-xs text-amber-700">Waiting for the seller to answer.</p>
            )}
            {(isOwner || q.mine) && (
              <button type="button" onClick={() => remove(q.id)} className="mt-2 text-xs font-semibold text-gray-500 hover:text-red-600">{isOwner ? 'Remove question' : 'Withdraw'}</button>
            )}
          </li>
        ))}
      </ul>
      {!isOwner && live && (
        signedIn ? (
          <form onSubmit={ask} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="qa-ask">Your question</label>
            <input id="qa-ask" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="e.g. Is the warranty still valid?" className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2" />
            <button disabled={busy} className="rounded-lg bg-gray-900 px-4 py-2 font-semibold text-white disabled:opacity-50">Ask publicly</button>
          </form>
        ) : (
          <p className="mt-3 text-sm"><Link href={`/auth?next=/listings/${listingId}`} className="font-semibold text-blue-600 hover:underline">Sign in</Link> to ask a question.</p>
        )
      )}
      <p className="mt-2 text-xs text-gray-500">Questions and answers are public. No phone numbers or links; use chat for private details.</p>
      {note && <p role="status" className={`mt-2 text-sm ${note.ok ? 'text-emerald-700' : 'text-red-600'}`}>{note.text}</p>}
    </section>
  );
}
