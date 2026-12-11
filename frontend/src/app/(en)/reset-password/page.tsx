'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Alert, Card } from '@/components';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PasswordField from '@/components/PasswordField';
import { apiCall } from '@/lib/api';
import { passwordPolicyProblem } from '@/lib/account';

export default function ResetPasswordPage() {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    // Kept in sessionStorage so a second effect run (React dev mode) or a refresh still has it
    // after the token is taken out of the address bar, history and any Referer.
    let t = new URLSearchParams(window.location.search).get('token');
    try {
      if (t) sessionStorage.setItem('suqly_reset_token', t);
      else t = sessionStorage.getItem('suqly_reset_token');
    } catch {
      /* storage blocked: the token from the URL still works for this page view */
    }
    setToken(t); // eslint-disable-line react-hooks/set-state-in-effect -- read once from the emailed link
    if (new URLSearchParams(window.location.search).has('token')) window.history.replaceState(null, '', '/reset-password');
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const weak = passwordPolicyProblem(password);
    if (weak) return setError(weak);
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    setError('');
    try {
      const res = await apiCall('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
      if (res?.token) localStorage.setItem('auth_token', res.token);
      try {
        sessionStorage.removeItem('suqly_reset_token');
      } catch {
        /* ignore */
      }
      window.location.href = '/account?reset=1'; // eslint-disable-line @next/next/no-location-assign-relative-destination -- full load so the header picks up the new session
    } catch (err) {
      const message = (err as Error).message || 'Could not change the password. Please try again.';
      if (/invalid or has expired/i.test(message)) setExpired(true);
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <div className="flex min-h-[70vh] items-center justify-center bg-linear-to-br from-blue-500 to-blue-700 p-4">
        <Card className="w-full max-w-md">
          {token === null || expired ? (
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-900">This link doesn&apos;t work any more</h1>
              <p className="mt-2 text-gray-600">Reset links work once and expire after 1 hour. Ask for a new one and use the latest email.</p>
              <Link href="/forgot-password" className="mt-6 block rounded-md bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700">Send a new link</Link>
            </div>
          ) : (
            <form noValidate onSubmit={submit} className="space-y-4">
              <h1 className="text-2xl font-bold text-gray-900">Choose a new password</h1>
              <p className="text-sm text-gray-600">You&apos;ll be signed in here, and signed out on your other devices.</p>
              {error && <Alert variant="error" message={error} onClose={() => setError('')} />}
              <PasswordField label="New password" name="new-password" autoComplete="new-password" strength value={password} onChange={setPassword} hint="At least 8 characters." />
              <PasswordField label="Repeat new password" name="confirm-password" autoComplete="new-password" value={confirm} onChange={setConfirm} error={confirm && confirm !== password ? 'The two passwords do not match.' : ''} />
              <Button type="submit" isLoading={busy} disabled={!token} className="w-full">Save new password</Button>
            </form>
          )}
        </Card>
      </div>
      <Footer />
    </>
  );
}
