'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { Ban, Flag, ShieldCheck } from 'lucide-react';
import { apiCall } from '@/lib/api';

const REASONS: [string, string][] = [
  ['scam', 'Scam or asked for money up front'],
  ['harassment', 'Rude, abusive or harassing'],
  ['fake', 'Fake item or false description'],
  ['no_show', 'Did not turn up / wasted my time'],
  ['spam', 'Spam or advertising'],
  ['other', 'Something else'],
];

// Report and block controls for a conversation, plus a link to the safety centre.
export default function ChatSafety({ partnerId, partnerName, listingId }: { partnerId: number; partnerName: string; listingId: number | null }) {
  const [open, setOpen] = useState<'report' | null>(null);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [blocked, setBlocked] = useState(false);

  async function report(e: FormEvent) {
    e.preventDefault();
    if (!reason) return setNote({ ok: false, text: 'Choose a reason.' });
    setBusy(true);
    setNote(null);
    try {
      const res = await apiCall(`/users/${partnerId}/report`, { method: 'POST', body: JSON.stringify({ reason, details, listingId }) });
      setNote({ ok: true, text: res?.message ?? 'Thanks. Our team will review this report.' });
      setOpen(null);
      setReason('');
      setDetails('');
    } catch (err) {
      setNote({ ok: false, text: (err as Error).message || 'Could not send the report. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  async function toggleBlock() {
    if (!blocked && !window.confirm(`Block ${partnerName}? They will not be able to message you.`)) return;
    setBusy(true);
    setNote(null);
    try {
      await apiCall(`/users/${partnerId}/block`, { method: blocked ? 'DELETE' : 'POST' });
      setBlocked(!blocked);
      setNote({ ok: true, text: blocked ? `${partnerName} is unblocked.` : `${partnerName} is blocked and cannot message you.` });
    } catch (err) {
      setNote({ ok: false, text: (err as Error).message || 'Could not update the block. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/safety#scams" className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Stay safe
        </Link>
        <button type="button" onClick={() => setOpen(open ? null : 'report')} aria-expanded={open === 'report'} className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:border-red-400 hover:text-red-700">
          <Flag className="h-4 w-4" aria-hidden="true" /> Report
        </button>
        <button type="button" onClick={() => void toggleBlock()} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:border-red-400 hover:text-red-700 disabled:opacity-50">
          <Ban className="h-4 w-4" aria-hidden="true" /> {blocked ? 'Unblock' : 'Block'}
        </button>
      </div>
      {open === 'report' && (
        <form onSubmit={report} className="mt-3 rounded-xl border border-red-100 bg-red-50/50 p-4">
          <fieldset>
            <legend className="font-semibold text-gray-900">Why are you reporting {partnerName}?</legend>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {REASONS.map(([value, label]) => (
                <label key={value} className="flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-gray-200 has-checked:ring-red-400">
                  <input type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-3 block text-sm font-medium text-gray-700">
            What happened? {reason === 'other' ? '(required)' : '(optional)'}
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={3} className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-base" />
          </label>
          <p className="mt-1 text-xs text-gray-500">Only the Suqly team sees this report. {partnerName} is not told who reported them.</p>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? 'Sending…' : 'Send report'}</button>
            <button type="button" onClick={() => setOpen(null)} className="rounded-lg px-4 py-2 font-semibold text-gray-600">Cancel</button>
          </div>
        </form>
      )}
      {note && <p role="status" className={`mt-2 text-sm ${note.ok ? 'text-emerald-700' : 'text-red-600'}`}>{note.text}</p>}
    </div>
  );
}
