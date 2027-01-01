'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Input, Alert, Card } from '@/components';
import { safeNextPath } from '@/lib/safe-next';
import { AUTH_TEXT, localiseValidation, type AuthLang } from '@/i18n/auth-text';
import PasswordField from '@/components/PasswordField';
import GoogleSignIn from '@/components/GoogleSignIn';
import AccountTypePicker, { type SellerType } from '@/components/AccountTypePicker';
import { NAME_PROBLEM, passwordPolicyProblem } from '@/lib/account';

// Shows the API's own message (e.g. "Please wait a minute…", "Too many wrong codes…") when it sends one.
async function apiErrorMessage(res: Response, fallback: string, t: (typeof AUTH_TEXT)[AuthLang]): Promise<string> {
  if (res.status === 429) {
    const body = await res.json().catch(() => null);
    const message = body?.error ?? body?.message;
    return typeof message === 'string' && message !== 'Too many requests' && t !== AUTH_TEXT.ar ? message : t.tooMany;
  }
  const body = await res.json().catch(() => null);
  const message = body?.error ?? body?.message;
  if (res.status >= 500 || message === 'Internal server error') return t.serverError;
  if (res.status === 403 && /suspended/i.test(String(message ?? ''))) return t.suspended;
  // Server messages are English; the Arabic page shows its own text for the same failure.
  if (t === AUTH_TEXT.ar) return fallback;
  return typeof message === 'string' ? message : fallback;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const RESEND_SECONDS = 60;
// Local (050 123 4567) or international (+971 50 123 4567); the API does the real check.
const looksLikePhone = (v: string) => /^[+\d\s().\-٠-٩۰-۹]+$/.test(v.trim()) && v.replace(/[^\d٠-٩۰-۹]/g, '').length >= 8;
// A visitor who came through an invite link (/r/<code>) is credited to the inviter once signed in.
// The API only accepts it for accounts made in the last 48 hours, so old accounts are unaffected.
async function claimInvite() {
  let code: string | null = null;
  try { code = localStorage.getItem('suqly_ref'); } catch { return; }
  const token = localStorage.getItem('auth_token');
  if (!code || !token) return;
  try {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/referrals/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code }),
    });
  } catch { /* not worth blocking sign-in for */ }
  try { localStorage.removeItem('suqly_ref'); } catch { /* ignore */ }
}

// Same for a group tracking link (?g=<code>), remembered by TrackLinkBeacon.
async function claimTrackLink() {
  let code: string | null = null;
  try { code = localStorage.getItem('suqly_track'); } catch { return; }
  const token = localStorage.getItem('auth_token');
  if (!code || !token) return;
  try {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/track/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code }),
    });
  } catch { /* not worth blocking sign-in for */ }
  try { localStorage.removeItem('suqly_track'); } catch { /* ignore */ }
}

const lower409 = (raw: { error?: unknown; message?: unknown } | null) => {
  const text = raw?.error ?? raw?.message;
  const m = typeof text === 'string' ? text.toLowerCase() : '';
  return m.includes('mobile') || m.includes('phone') ? 'phone' : 'email';
};

const goNext = async () => {
  await Promise.all([claimInvite(), claimTrackLink()]);
  window.location.href = safeNextPath(new URLSearchParams(window.location.search).get('next'));
};

// New Business accounts go straight to the trade-licence page (needed before posting); new Employers are
// offered it (optional, for the verified badge). Both then continue to where they were going.
const goAfterSignUp = async (type: SellerType) => {
  if (type === 'individual') return goNext();
  await Promise.all([claimInvite(), claimTrackLink()]);
  const next = safeNextPath(new URLSearchParams(window.location.search).get('next'));
  window.location.href = `/account/employer?type=${type}&next=${encodeURIComponent(next)}`;
};

export default function AuthForm({ lang = 'en' }: { lang?: AuthLang }) {
  const t = AUTH_TEXT[lang];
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
  const [sellerType, setSellerType] = useState<SellerType>('individual');
  const [signinMode, setSigninMode] = useState<'password' | 'otp'>('password');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [notice, setNotice] = useState('');
  // Which register field the API said is already taken, so it can be marked.
  const [taken, setTaken] = useState<{ email?: boolean; phone?: boolean }>({});
  // Seconds until another code may be requested (the API allows one SMS per number per minute).
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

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
      setError(t.enterEmailPassword);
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
        setError(await apiErrorMessage(res, t.invalidLogin, t));
      }
    } catch {
      setError(t.network);
    } finally {
      setLoading(false);
    }
  };

  // "Continue with Google": the button hands us Google's signed token; the API checks it.
  const handleGoogle = async (credential: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('auth_token', data.token);
        goNext();
      } else {
        setError(await apiErrorMessage(res, t.googleFailed, t));
      }
    } catch {
      setError(t.network);
    } finally {
      setLoading(false);
    }
  };

  const handleGetOtp = async () => {
    if (!looksLikePhone(phone)) {
      setError(t.enterPhone);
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
        setOtp('');
        setResendIn(RESEND_SECONDS);
        setNotice(showOtp ? t.newCode : '');
      } else {
        setError(await apiErrorMessage(res, t.codeNotSent, t));
      }
    } catch {
      setError(t.network);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setError(t.enterCode);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The consent line under the button covers a first sign-in that creates the account.
        body: JSON.stringify({ phone, code: otp, termsAccepted: true }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('auth_token', data.token);
        goNext();
      } else {
        setError(await apiErrorMessage(res, t.wrongCode, t));
      }
    } catch {
      setError(t.network);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    const weak = passwordPolicyProblem(password, { email, phone, name });
    const problem = NAME_PROBLEM(name)
      ?? (!EMAIL_RE.test(email.trim())
        ? t.enterValidEmail
        : !looksLikePhone(phone)
          ? t.enterPhone
          : weak
            ? weak
            : !termsAccepted
              ? t.acceptTerms
              : '');
    if (problem) {
      setError(localiseValidation(problem, lang) ?? problem);
      return;
    }
    setLoading(true);
    setError('');
    setTaken({});
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), phone, password, termsAccepted, sellerType }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.token) {
          // Signed in straight away; the email link only confirms the address.
          localStorage.setItem('auth_token', data.token);
          goAfterSignUp(sellerType);
          return;
        }
        switchTab('signin');
        setSigninMode('password');
        setLoginEmail(email.trim());
        setPassword('');
        setNotice(t.accountCreated);
      } else {
        const raw = res.status === 409 ? await res.clone().json().catch(() => null) : null;
        const message = await apiErrorMessage(res, t.registerFailed, t);
        if (res.status === 409) {
          const rawText = raw?.error ?? raw?.message;
          const lower = (typeof rawText === 'string' ? rawText : message).toLowerCase();
          setTaken({ email: lower.includes('email'), phone: lower.includes('mobile') || lower.includes('phone') });
        }
        setError(res.status === 409 && lang === 'ar' ? (lower409(raw) === 'phone' ? t.phoneTaken : t.emailTaken) : message);
      }
    } catch {
      setError(t.network);
    } finally {
      setLoading(false);
    }
  };

  const tabClass = (active: boolean) =>
    `pb-2 font-semibold border-b-2 ${active ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600'}`;

  return (
    <>
    <div className="min-h-screen bg-linear-to-br from-blue-500 to-blue-700 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <h1 className="mb-4 text-2xl font-bold text-gray-900">{tab === 'signin' ? t.titleSignin : t.titleRegister}</h1>
        <div className="flex gap-4 mb-6 border-b" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'signin'} onClick={() => switchTab('signin')} className={tabClass(tab === 'signin')}>
            {t.tabSignin}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'register'} onClick={() => switchTab('register')} className={tabClass(tab === 'register')}>
            {t.tabRegister}
          </button>
        </div>

        {error && <Alert variant="error" message={error} onClose={() => setError('')} />}
        {tab === 'register' && (taken.email || taken.phone) && (
          <button type="button" onClick={signInInstead} className="-mt-2 mb-4 w-full rounded-lg border-2 border-blue-600 py-2.5 text-sm font-semibold text-blue-600 hover:bg-blue-50">
            {taken.email || !taken.phone ? t.signInWithEmail : t.signInWithPhone}
          </button>
        )}
        {notice && <Alert variant="success" message={notice} onClose={() => setNotice('')} />}
        <GoogleSignIn
          lang={lang}
          orText={t.orEmail}
          onToken={handleGoogle}
          onError={() => setError(t.googleFailed)}
          agreeText={
            <>
              {t.googleAgree}{' '}
              <Link href="/terms" target="_blank" className="font-semibold text-blue-600 hover:underline">{t.terms}</Link> {t.and}{' '}
              <Link href="/privacy" target="_blank" className="font-semibold text-blue-600 hover:underline">{t.privacy}</Link>.
            </>
          }
        />

        {tab === 'signin' && signinMode === 'password' && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); void handleEmailLogin(); }} className="space-y-4">
            <Input
              label={t.email}
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder="john@example.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
            />
            <PasswordField lang={lang} label={t.password} name="password" value={loginPassword} onChange={setLoginPassword} />
            <div className="-mt-2 text-end">
              <Link href={`/forgot-password${EMAIL_RE.test(loginEmail.trim()) ? `?email=${encodeURIComponent(loginEmail.trim())}` : ''}`} className="text-sm font-semibold text-blue-600 hover:underline">
                {t.forgot}
              </Link>
            </div>
            <Button type="submit" isLoading={loading} className="w-full">
              {t.signIn}
            </Button>
            <button type="button" onClick={() => { setSigninMode('otp'); setError(''); }} className="w-full py-2 text-sm text-blue-600 hover:underline">
              {t.useOtp}
            </button>
            <p className="text-center text-sm text-gray-600">
              {t.newToSuqly}{' '}
              <button type="button" onClick={() => switchTab('register')} className="font-semibold text-blue-600 hover:underline">
                {t.createAccountLink}
              </button>
            </p>
          </form>
        )}

        {tab === 'signin' && signinMode === 'otp' && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); void (showOtp ? handleVerifyOtp() : handleGetOtp()); }} className="space-y-4">
            {!showOtp ? (
              <>
                <Input
                  label={t.mobile}
                  type="tel"
                  name="tel"
                  autoComplete="tel"
                  placeholder="050 123 4567"
                  hint={t.mobileHint}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
                <Button type="submit" isLoading={loading} className="w-full">
                  {t.getOtp}
                </Button>
              </>
            ) : (
              <>
                <Input
                  label={t.code}
                  type="text"
                  name="one-time-code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="000000"
                  hint={t.codeSentTo(phone.trim())}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
                <Button type="submit" isLoading={loading} className="w-full">
                  {t.verify}
                </Button>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <button type="button" onClick={() => { setShowOtp(false); setOtp(''); setError(''); setNotice(''); }} className="font-semibold text-gray-600 hover:underline">
                    {t.changeNumber}
                  </button>
                  <button type="button" disabled={resendIn > 0 || loading} onClick={() => void handleGetOtp()} className="font-semibold text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline">
                    {resendIn > 0 ? t.resendIn(resendIn) : t.resend}
                  </button>
                </div>
              </>
            )}
            <p className="text-center text-xs text-gray-500">
              {t.otpConsentA}{' '}
              <Link href="/terms" target="_blank" className="font-semibold text-blue-600 hover:underline">{t.terms}</Link> {t.and}{' '}
              <Link href="/privacy" target="_blank" className="font-semibold text-blue-600 hover:underline">{t.privacy}</Link>.
            </p>
            <button
              type="button"
              onClick={() => {
                setSigninMode('password');
                setShowOtp(false);
                setError('');
              }}
              className="w-full py-2 text-sm text-blue-600 hover:underline"
            >
              {t.usePassword}
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); void handleRegister(); }} className="space-y-4">
            <Input
              label={t.fullName}
              type="text"
              name="name"
              autoComplete="name"
              placeholder={t.namePlaceholder}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label={t.email}
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder="john@example.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setTaken((t) => ({ ...t, email: false })); }}
              error={taken.email ? t.emailTaken : ''}
              required
            />
            <Input
              label={t.mobile}
              type="tel"
              name="tel"
              autoComplete="tel"
              placeholder="050 123 4567"
              hint={t.mobileHint}
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setTaken((t) => ({ ...t, phone: false })); }}
              error={taken.phone ? t.phoneTaken : ''}
              required
            />
            <PasswordField
              lang={lang}
              label={t.password}
              name="new-password"
              autoComplete="new-password"
              strength
              context={{ email, phone, name }}
              hint={t.passwordHint}
              value={password}
              onChange={setPassword}
            />
            <AccountTypePicker value={sellerType} onChange={setSellerType} lang={lang} />
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded"
              />
              <span className="text-sm text-gray-700">
                {t.agreeA}{' '}
                <Link href="/terms" target="_blank" className="font-semibold text-blue-600 hover:underline">{t.termsOfService}</Link>
                {' '}{t.and}{' '}
                <Link href="/privacy" target="_blank" className="font-semibold text-blue-600 hover:underline">{t.privacy}</Link>
              </span>
            </label>
            <Button type="submit" isLoading={loading} className="w-full">
              {t.createAccount}
            </Button>
            <p className="text-center text-sm text-gray-600">
              {t.haveAccount}{' '}
              <button type="button" onClick={() => switchTab('signin')} className="font-semibold text-blue-600 hover:underline">
                {t.signInLink}
              </button>
            </p>
          </form>
        )}

      </Card>
    </div>
    </>
  );
}
