'use client';

import { FormEvent, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CheckCircle2, Copy, Download, ShieldAlert, ShieldCheck } from 'lucide-react';
import { adminFetch, replaceAdminToken } from '@/lib/admin/api';
import { Btn, Card, PageHeader } from '@/components/admin-panel/ui';

type Status = { enabled: boolean; recoveryCodesLeft: number; sessionVerified: boolean };
const field = 'mt-1 block w-full max-w-[12rem] rounded-lg border border-slate-300 px-3 py-2 font-mono text-lg tracking-[0.25em] focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

// Two-step sign-in with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, …).
export default function AdminSecurityPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [setup, setSetup] = useState<{ secret: string; otpauthUrl: string; qr: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = () => adminFetch<{ data: Status }>('/auth/mfa').then((r) => setStatus(r.data)).catch((e) => setMsg({ ok: false, text: (e as Error).message }));
  useEffect(() => {
    load();
  }, []);

  async function run<T>(fn: () => Promise<T>, after: (r: T) => void) {
    setBusy(true);
    setMsg(null);
    try {
      after(await fn());
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message || 'Something went wrong. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  const start = () =>
    run(
      () => adminFetch<{ data: { secret: string; otpauthUrl: string } }>('/auth/mfa/setup', { method: 'POST' }),
      async (r) => setSetup({ ...r.data, qr: await QRCode.toDataURL(r.data.otpauthUrl, { margin: 1, width: 220 }) }),
    );

  const enable = (e: FormEvent) => {
    e.preventDefault();
    run(
      () => adminFetch<{ data: { recoveryCodes: string[]; token: string } }>('/auth/mfa/enable', { method: 'POST', body: JSON.stringify({ code }) }),
      (r) => {
        replaceAdminToken(r.data.token); // this session counts as verified; other admin sessions must sign in again
        setCodes(r.data.recoveryCodes);
        setSetup(null);
        setCode('');
        load();
      },
    );
  };

  const disable = (e: FormEvent) => {
    e.preventDefault();
    run(
      () => adminFetch<{ data: { token: string } }>('/auth/mfa/disable', { method: 'POST', body: JSON.stringify({ code }) }),
      (r) => {
        replaceAdminToken(r.data.token);
        setCode('');
        setCodes(null);
        setMsg({ ok: true, text: 'Two-step sign-in is off. Your password alone now signs you in.' });
        load();
      },
    );
  };

  const newCodes = () =>
    run(
      () => adminFetch<{ data: { recoveryCodes: string[] } }>('/auth/mfa/recovery-codes', { method: 'POST', body: JSON.stringify({ code }) }),
      (r) => {
        setCodes(r.data.recoveryCodes);
        setCode('');
        load();
      },
    );

  const saveCodes = () => {
    const blob = new Blob([`Suqly Admin recovery codes\nEach code works once.\n\n${codes!.join('\n')}\n`], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'suqly-admin-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const codeInput = (
    <label className="block text-sm font-medium text-slate-700">
      Code from your app
      <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={20} value={code} onChange={(e) => setCode(e.target.value)} className={field} placeholder="123456" />
    </label>
  );

  return (
    <>
      <PageHeader title="Two-step sign-in" description="Ask for a code from your phone as well as your password when you sign in to this panel." />

      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`mb-4 max-w-2xl rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{msg.text}</p>}

      {codes && (
        <Card className="mb-5 max-w-2xl" title="Save your recovery codes">
          <p className="text-sm text-slate-600">If you lose your phone, sign in with one of these instead of a code. Each works once. They are shown only now.</p>
          <ul className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-4 font-mono text-sm text-slate-800 sm:grid-cols-3">
            {codes.map((c) => <li key={c}>{c}</li>)}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn onClick={saveCodes}><Download className="h-4 w-4" /> Download</Btn>
            <Btn onClick={() => navigator.clipboard?.writeText(codes.join('\n'))}><Copy className="h-4 w-4" /> Copy</Btn>
            <Btn tone="primary" onClick={() => setCodes(null)}><CheckCircle2 className="h-4 w-4" /> I have saved them</Btn>
          </div>
        </Card>
      )}

      {!status ? null : status.enabled ? (
        <Card className="max-w-2xl">
          <p className="flex items-center gap-2 font-semibold text-emerald-700"><ShieldCheck className="h-5 w-5" /> On</p>
          <p className="mt-1 text-sm text-slate-600">Signing in to this panel asks for a code from your authenticator app. {status.recoveryCodesLeft} recovery code{status.recoveryCodesLeft === 1 ? '' : 's'} left.</p>
          {status.recoveryCodesLeft <= 3 && <p className="mt-2 text-sm text-amber-700">Running low: make new recovery codes below.</p>}
          <form onSubmit={disable} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
            {codeInput}
            <div className="flex flex-wrap gap-2">
              <Btn type="button" busy={busy} onClick={newCodes}>New recovery codes</Btn>
              <Btn tone="danger" type="submit" busy={busy}>Turn off</Btn>
            </div>
            <p className="text-xs text-slate-500">Both need a current code. To move to a new phone, turn it off and set it up again.</p>
          </form>
        </Card>
      ) : setup ? (
        <Card className="max-w-2xl" title="Set up your authenticator app">
          <ol className="list-decimal space-y-4 pl-5 text-sm text-slate-700">
            <li>
              Open an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password …) and scan this code.
              <img src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} className="mt-3 rounded-lg ring-1 ring-slate-200" />
              <span className="mt-2 block text-xs text-slate-500">Can&apos;t scan? Enter this key: <code className="select-all break-all rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">{setup.secret.match(/.{1,4}/g)?.join(' ')}</code></span>
            </li>
            <li>
              <form onSubmit={enable} className="space-y-3">
                Enter the 6-digit code the app shows.
                {codeInput}
                <Btn tone="primary" type="submit" busy={busy}>Turn on</Btn>
              </form>
            </li>
          </ol>
        </Card>
      ) : (
        <Card className="max-w-2xl">
          <p className="flex items-center gap-2 font-semibold text-amber-700"><ShieldAlert className="h-5 w-5" /> Off</p>
          <p className="mt-1 text-sm text-slate-600">Anyone who learns your password can open this panel. Turn on two-step sign-in so they would also need your phone.</p>
          <Btn tone="primary" className="mt-4" busy={busy} onClick={start}><ShieldCheck className="h-4 w-4" /> Set up</Btn>
        </Card>
      )}
    </>
  );
}
