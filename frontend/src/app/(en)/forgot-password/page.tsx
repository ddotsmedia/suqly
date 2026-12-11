'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { MailCheck } from 'lucide-react';
import { Button, Input, Alert, Card } from '@/components';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');

  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('email');
    if (e) setEmail(e); // eslint-disable-line react-hooks/set-state-in-effect -- prefill from the sign-in form
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) return setError('Enter the email you registered with, e.g. name@example.com');
    setBusy(true);
    setError('');
    try {
      await apiCall('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: value }) });
      setSentTo(value);
    } catch (err) {
      setError((err as Error).message || 'Could not send the link. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <div className="flex min-h-[70vh] items-center justify-center bg-linear-to-br from-blue-500 to-blue-700 p-4">
        <Card className="w-full max-w-md">
          {sentTo ? (
            <div className="text-center" role="status">
              <MailCheck className="mx-auto h-12 w-12 text-emerald-600" aria-hidden="true" />
              <h1 className="mt-3 text-2xl font-bold text-gray-900">Check your email</h1>
              <p className="mt-2 text-gray-600">
                If <b className="break-all">{sentTo}</b> has a Suqly account, a link to choose a new password is on its way. It works once, for 1 hour.
              </p>
              <p className="mt-3 text-sm text-gray-500">Nothing after a few minutes? Check spam, or sign in with a code sent to your mobile instead.</p>
              <div className="mt-6 grid gap-2">
                <Link href="/auth" className="rounded-md bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700">Back to sign in</Link>
                <button type="button" onClick={() => setSentTo('')} className="py-2 text-sm font-semibold text-blue-600 hover:underline">Use a different email</button>
              </div>
            </div>
          ) : (
            <form noValidate onSubmit={submit} className="space-y-4">
              <h1 className="text-2xl font-bold text-gray-900">Forgot your password?</h1>
              <p className="text-sm text-gray-600">Enter the email you registered with and we&apos;ll send you a link to choose a new one.</p>
              {error && <Alert variant="error" message={error} onClose={() => setError('')} />}
              <Input label="Email" type="email" name="email" autoComplete="email" inputMode="email" placeholder="john@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Button type="submit" isLoading={busy} className="w-full">Send reset link</Button>
              <p className="text-center text-sm text-gray-600">
                Remembered it? <Link href="/auth" className="font-semibold text-blue-600 hover:underline">Sign in</Link>
              </p>
              <p className="text-center text-xs text-gray-500">Signed up with your mobile only? Use &quot;Sign in with phone OTP&quot; on the sign-in page; no password needed.</p>
            </form>
          )}
        </Card>
      </div>
      <Footer />
    </>
  );
}
