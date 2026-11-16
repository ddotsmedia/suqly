'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Input, Alert, Card } from '@/components';
import { safeNextPath } from '@/lib/safe-next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

// Shows the API's own message (e.g. "Please wait a minute…", "Too many wrong codes…") when it sends one.
async function apiErrorMessage(res: Response, fallback: string): Promise<string> {
  if (res.status === 429) {
    const body = await res.json().catch(() => null);
    const message = body?.error ?? body?.message;
    return typeof message === 'string' && message !== 'Too many requests' ? message : 'Too many attempts. Please wait a minute and try again.';
  }
  const body = await res.json().catch(() => null);
  const message = body?.error ?? body?.message;
  if (res.status >= 500 || message === 'Internal server error') return 'Something went wrong on our side. Please try again in a moment.';
  return typeof message === 'string' ? message : fallback;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Local (050 123 4567) or international (+971 50 123 4567); the API does the real check.
const looksLikePhone = (v: string) => /^[+\d\s().\-٠-٩۰-۹]+$/.test(v.trim()) && v.replace(/[^\d٠-٩۰-۹]/g, '').length >= 8;
const NETWORK_ERROR = 'Could not reach Suqly. Check your connection and try again.';
const goNext = () => {
  window.location.href = safeNextPath(new URLSearchParams(window.location.search).get('next'));
};

export default function AuthPage() {
  const [tab, setTab] = useState<'signin' | 'register'>('signin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [showOtp, setShowOtp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [signinMode, setSigninMode] = useState<'password' | 'otp'>('password');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [notice, setNotice] = useState('');
  // Which register field the API said is already taken, so it can be marked.
  const [taken, setTaken] = useState<{ email?: boolean; phone?: boolean }>({});

  // /auth?tab=register opens the Register tab directly.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tab') === 'register') setTab('register');
  }, []);

  const switchTab = (next: 'signin' | 'register') => {
    setTab(next);
    setError('');
    setNotice('');
    setTaken({});
  };

  // From an "already registered" error: open Sign in with the right method and details filled in.
  const signInInstead = () => {
    const useEmail = !!taken.email || !taken.phone;
    switchTab('signin');
    setSigninMode(useEmail ? 'password' : 'otp');
    setShowOtp(false);
    if (useEmail) setLoginEmail(email.trim());
  };

  const handleEmailLogin = async () => {
    if (!EMAIL_RE.test(loginEmail.trim()) || !loginPassword) {
      setError('Enter your email and password');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('auth_token', data.token);
        goNext();
      } else {
        setError(await apiErrorMessage(res, 'Invalid email or password'));
      }
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const handleGetOtp = async () => {
    if (!looksLikePhone(phone)) {
      setError('Enter your mobile number, e.g. 050 123 4567');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      if (res.ok) {
        setShowOtp(true);
      } else {
        setError(await apiErrorMessage(res, 'Could not send the code. Please try again.'));
      }
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit code we sent you');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otp }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('auth_token', data.token);
        goNext();
      } else {
        setError(await apiErrorMessage(res, 'That code is not right. Please try again.'));
      }
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    const problem = !name.trim()
      ? 'Enter your full name'
      : !EMAIL_RE.test(email.trim())
        ? 'Enter a valid email address'
        : !looksLikePhone(phone)
          ? 'Enter your mobile number, e.g. 050 123 4567'
          : password.length < 8
            ? 'Password must be at least 8 characters'
            : !termsAccepted
              ? 'Please accept the Terms of Service and Privacy Policy'
              : '';
    if (problem) {
      setError(problem);
      return;
    }
    setLoading(true);
    setError('');
    setTaken({});
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), phone, password, termsAccepted }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.token) {
          // Signed in straight away; the email link only confirms the address.
          localStorage.setItem('auth_token', data.token);
          goNext();
          return;
        }
        switchTab('signin');
        setSigninMode('password');
        setLoginEmail(email.trim());
        setPassword('');
        setNotice('Account created. Sign in below.');
      } else {
        const message = await apiErrorMessage(res, 'Could not create your account. Please try again.');
        if (res.status === 409) {
          const lower = message.toLowerCase();
          setTaken({ email: lower.includes('email'), phone: lower.includes('mobile') || lower.includes('phone') });
        }
        setError(message);
      }
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const tabClass = (active: boolean) =>
    `pb-2 font-semibold border-b-2 ${active ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600'}`;

  return (
    <>
    <Header />
    <div className="min-h-screen bg-linear-to-br from-blue-500 to-blue-700 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <h1 className="mb-4 text-2xl font-bold text-gray-900">{tab === 'signin' ? 'Sign in to Suqly' : 'Create your Suqly account'}</h1>
        <div className="flex gap-4 mb-6 border-b" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'signin'} onClick={() => switchTab('signin')} className={tabClass(tab === 'signin')}>
            Sign In
          </button>
          <button type="button" role="tab" aria-selected={tab === 'register'} onClick={() => switchTab('register')} className={tabClass(tab === 'register')}>
            Register
          </button>
        </div>

        {error && <Alert variant="error" message={error} onClose={() => setError('')} />}
        {tab === 'register' && (taken.email || taken.phone) && (
          <button type="button" onClick={signInInstead} className="-mt-2 mb-4 w-full rounded-lg border-2 border-blue-600 py-2.5 text-sm font-semibold text-blue-600 hover:bg-blue-50">
            {taken.email || !taken.phone ? 'Sign in with this email' : 'Sign in with this mobile number'}
          </button>
        )}
        {notice && <Alert variant="success" message={notice} onClose={() => setNotice('')} />}

        {tab === 'signin' && signinMode === 'password' && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); void handleEmailLogin(); }} className="space-y-4">
            <Input
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder="john@example.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
            />
            <Button type="submit" isLoading={loading} className="w-full">
              Sign In
            </Button>
            <button type="button" onClick={() => { setSigninMode('otp'); setError(''); }} className="w-full py-2 text-sm text-blue-600 hover:underline">
              Sign in with phone OTP instead
            </button>
            <p className="text-center text-sm text-gray-600">
              New to Suqly?{' '}
              <button type="button" onClick={() => switchTab('register')} className="font-semibold text-blue-600 hover:underline">
                Create an account
              </button>
            </p>
          </form>
        )}

        {tab === 'signin' && signinMode === 'otp' && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); void (showOtp ? handleVerifyOtp() : handleGetOtp()); }} className="space-y-4">
            {!showOtp ? (
              <>
                <Input
                  label="Mobile number"
                  type="tel"
                  name="tel"
                  autoComplete="tel"
                  placeholder="050 123 4567"
                  hint="UAE mobile, or include your country code"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
                <Button type="submit" isLoading={loading} className="w-full">
                  Get OTP
                </Button>
              </>
            ) : (
              <>
                <Input
                  label="Code"
                  type="text"
                  name="one-time-code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="000000"
                  hint={`We sent a 6-digit code to ${phone}`}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
                <Button type="submit" isLoading={loading} className="w-full">
                  Verify & Sign In
                </Button>
                <Button type="button" variant="ghost" onClick={() => { setShowOtp(false); setOtp(''); setError(''); }} className="w-full">
                  Back
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setSigninMode('password');
                setShowOtp(false);
                setError('');
              }}
              className="w-full py-2 text-sm text-blue-600 hover:underline"
            >
              Sign in with email and password instead
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); void handleRegister(); }} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder="john@example.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setTaken((t) => ({ ...t, email: false })); }}
              error={taken.email ? 'This email is already registered' : ''}
              required
            />
            <Input
              label="Mobile number"
              type="tel"
              name="tel"
              autoComplete="tel"
              placeholder="050 123 4567"
              hint="UAE mobile, or include your country code"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setTaken((t) => ({ ...t, phone: false })); }}
              error={taken.phone ? 'This mobile number is already registered' : ''}
              required
            />
            <Input
              label="Password"
              type="password"
              name="new-password"
              autoComplete="new-password"
              placeholder="••••••••"
              hint="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded"
              />
              <span className="text-sm text-gray-700">
                I agree to the{' '}
                <Link href="/terms" target="_blank" className="font-semibold text-blue-600 hover:underline">Terms of Service</Link>
                {' '}and{' '}
                <Link href="/privacy" target="_blank" className="font-semibold text-blue-600 hover:underline">Privacy Policy</Link>
              </span>
            </label>
            <Button type="submit" isLoading={loading} className="w-full">
              Create Account
            </Button>
            <p className="text-center text-sm text-gray-600">
              Already have an account?{' '}
              <button type="button" onClick={() => switchTab('signin')} className="font-semibold text-blue-600 hover:underline">
                Sign in
              </button>
            </p>
          </form>
        )}

      </Card>
    </div>
    <Footer />
    </>
  );
}
