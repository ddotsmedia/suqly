'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { adminLogin, setAdminToken } from '@/lib/admin/api';
import { useAdminHref } from '@/components/admin-panel/ui';

export default function AdminLoginPage() {
  const router = useRouter();
  const to = useAdminHref();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your admin email and password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { token } = await adminLogin(email, password);
      setAdminToken(token, remember);
      // Only follow "next" back into the panel.
      const next = new URLSearchParams(window.location.search).get('next') ?? '';
      router.replace(next.startsWith('/') && !next.startsWith('//') && !next.includes('/login') ? next : to('/'));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-indigo-600/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-32 h-[30rem] w-[30rem] rounded-full bg-fuchsia-600/20 blur-3xl" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-xl shadow-indigo-900/50">
            <ShieldCheck className="h-7 w-7 text-white" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-bold text-white">Suqly Admin</h1>
          <p className="mt-1 text-sm text-slate-400">Staff only. Every action is recorded.</p>
        </div>
        <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl bg-white/5 p-6 shadow-2xl ring-1 ring-white/10 backdrop-blur">
          {error && <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2.5 text-sm text-rose-300 ring-1 ring-rose-500/30">{error}</p>}
          <label className="block">
            <span className="text-sm font-medium text-slate-300">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border-0 bg-white/10 px-3.5 py-2.5 text-white ring-1 ring-inset ring-white/15 placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-400"
              placeholder="you@suqly.com"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-300">Password</span>
            <span className="relative mt-1.5 block">
              <input
                type={show ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border-0 bg-white/10 px-3.5 py-2.5 pr-11 text-white ring-1 ring-inset ring-white/15 focus:ring-2 focus:ring-indigo-400"
              />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-white" aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-slate-300">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded border-white/20 bg-white/10" />
            Keep me signed in on this device
          </label>
          <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-linear-to-r from-indigo-500 to-violet-500 px-4 py-2.5 font-semibold text-white shadow-lg shadow-indigo-900/40 hover:from-indigo-400 hover:to-violet-400 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LockKeyhole className="h-4 w-4" aria-hidden="true" />}
            Sign in
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-slate-500">Admin and moderator accounts only. Five attempts a minute.</p>
      </div>
    </main>
  );
}
