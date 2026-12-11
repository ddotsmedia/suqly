'use client';

import { FormEvent, useState } from 'react';
import { adminFetch, replaceAdminToken } from '@/lib/admin/api';
import { passwordPolicyProblem } from '@/lib/account';
import { Btn, Card, PageHeader } from '@/components/admin-panel/ui';

const field = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

// Same endpoint as Account settings on suqly.com; the admin token is a normal sign-in token for this account.
export default function AdminPasswordPage() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!current) return setMsg({ ok: false, text: 'Enter your current password.' });
    const weak = passwordPolicyProblem(next);
    if (weak) return setMsg({ ok: false, text: weak });
    if (next !== confirm) return setMsg({ ok: false, text: 'The two new passwords do not match.' });
    if (next === current) return setMsg({ ok: false, text: 'Choose a password different from the current one.' });
    setBusy(true);
    try {
      const res = await adminFetch<{ token?: string }>('/users/me/password', { method: 'POST', body: JSON.stringify({ currentPassword: current, newPassword: next }) });
      if (res?.token) replaceAdminToken(res.token); // other sessions are signed out; keep this one
      setCurrent('');
      setNext('');
      setConfirm('');
      setMsg({ ok: true, text: 'Password changed. Other sessions, here and on suqly.com, have been signed out.' });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message || 'Could not change the password. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Change password" description="This is your suqly.com password. It is used for this panel and the main site." />
      <Card className="max-w-lg">
        <form onSubmit={submit} noValidate className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Current password
            <input type="password" name="current-password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={field} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            New password
            <input type="password" name="new-password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={field} />
            <span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters.</span>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Repeat new password
            <input type="password" name="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
          </label>
          {msg && (
            <p role={msg.ok ? 'status' : 'alert'} className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{msg.text}</p>
          )}
          <Btn tone="primary" type="submit" busy={busy}>Change password</Btn>
        </form>
      </Card>
    </>
  );
}
