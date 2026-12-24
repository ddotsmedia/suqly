'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, BadgeCheck, Bell, Download, KeyRound, Loader2, Mail, MessageCircle, Phone, Settings, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { isPlaceholderEmail, passwordProblem } from '@/lib/account';
import HeroBackdrop from '@/components/HeroBackdrop';

interface Me {
  id: number;
  email?: string;
  phone?: string;
  displayName?: string;
  bio?: string;
  language?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  showPhoneContact?: boolean;
}

const inputClass =
  'mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-gray-900 shadow-xs focus:border-blue-500 focus:outline-hidden focus:ring-4 focus:ring-blue-100';

function Card({ icon: Icon, title, children, tone = 'from-blue-500 to-indigo-500' }: { icon: typeof Settings; title: string; children: ReactNode; tone?: string }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-xs ring-1 ring-gray-100">
      <h2 className="flex items-center gap-3 text-lg font-bold text-gray-900">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br ${tone} text-white`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Notice({ kind, children }: { kind: 'ok' | 'error'; children: ReactNode }) {
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-xl px-4 py-2.5 text-sm font-medium ${kind === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
      {children}
    </p>
  );
}

// Right of access: a copy of everything Suqly holds for this account, as a JSON file.
function DownloadDataCard() {
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');
  const download = async () => {
    setState('busy');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/users/me/export`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token') ?? ''}` },
      });
      if (!res.ok) throw new Error(String(res.status));
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = 'suqly-my-data.json';
      a.click();
      URL.revokeObjectURL(url);
      setState('idle');
    } catch {
      setState('error');
    }
  };
  return (
    <Card icon={Download} title="Download my data" tone="from-slate-500 to-slate-700">
      <p className="text-sm text-gray-600">Get a copy of your profile, ads, messages, saved searches, job applications and bookings as a JSON file.</p>
      <button type="button" onClick={download} disabled={state === 'busy'} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">
        {state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
        {state === 'busy' ? 'Preparing…' : 'Download my data'}
      </button>
      {state === 'error' && <Notice kind="error">Could not prepare your data. Please try again.</Notice>}
    </Card>
  );
}

// Seller choice: show Call / WhatsApp buttons on their ads. Off by default; needs a verified mobile.
function PhoneContactCard({ me, onChange }: { me: Me; onChange: (on: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const on = Boolean(me.showPhoneContact);
  const verified = Boolean(me.phone && me.phoneVerified);
  const toggle = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await apiCall(`/users/${me.id}`, { method: 'PUT', body: JSON.stringify({ showPhoneContact: !on }) });
      onChange(!on);
      setMsg({ kind: 'ok', text: !on ? 'Call and WhatsApp buttons are now on your ads.' : 'Buyers can now reach you by Suqly chat only.' });
    } catch (e: any) {
      setMsg({ kind: 'error', text: e?.message || 'Could not save. Please try again.' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card icon={MessageCircle} title="Call and WhatsApp on my ads" tone="from-green-500 to-emerald-600">
      <p className="text-sm text-gray-600">Show Call and WhatsApp buttons on your ads. Your number stays hidden until a signed-in buyer taps one. Chat always stays on.</p>
      {verified ? (
        <label className="mt-4 flex cursor-pointer items-center gap-3">
          <input type="checkbox" checked={on} disabled={busy} onChange={toggle} className="h-5 w-5 rounded border-gray-300 text-green-600 focus:ring-green-500" />
          <span className="font-medium text-gray-800">{on ? 'On' : 'Off'} — buyers can call or WhatsApp {me.phone}</span>
        </label>
      ) : (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">Verify your mobile number to use this.</p>
      )}
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
    </Card>
  );
}

export default function AccountPage() {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(true);
  const [me, setMe] = useState<Me | null>(null);
  const [hasPassword, setHasPassword] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [profileMsg, setProfileMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [emailMsg, setEmailMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [savingEmail, setSavingEmail] = useState(false);

  const [deleteWord, setDeleteWord] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      setSignedIn(false);
      return;
    }
    apiCall('/users/me')
      .then((res) => {
        setMe(res.data);
        setDisplayName(res.data?.displayName ?? '');
        setBio(res.data?.bio ?? '');
      })
      .catch(() => setSignedIn(false));
    if (new URLSearchParams(window.location.search).get('reset') === '1') {
      setPwMsg({ kind: 'ok', text: 'Your new password is saved. Other devices have been signed out.' });
    }
    apiCall('/users/me/account')
      .then((res) => setHasPassword(Boolean(res.data?.hasPassword)))
      .catch(() => {});
  }, []);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (!me) return;
    if (!displayName.trim()) return setProfileMsg({ kind: 'error', text: 'Add a display name.' });
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await apiCall(`/users/${me.id}`, { method: 'PUT', body: JSON.stringify({ displayName: displayName.trim(), bio }) });
      setProfileMsg({ kind: 'ok', text: 'Profile saved.' });
    } catch {
      setProfileMsg({ kind: 'error', text: 'Could not save your profile. Try again.' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    const problem = passwordProblem(newPassword, confirmPassword, hasPassword ? currentPassword : undefined, {
      email: isPlaceholderEmail(me?.email) ? '' : me?.email,
      phone: me?.phone,
      name: me?.displayName,
    });
    if (problem) return setPwMsg({ kind: 'error', text: problem });
    setSavingPw(true);
    setPwMsg(null);
    try {
      const res = await apiCall('/users/me/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: hasPassword ? currentPassword : undefined, newPassword }),
      });
      // Changing the password signs out every session; this one gets a fresh token.
      if (res?.token) localStorage.setItem('auth_token', res.token);
      setPwMsg({
        kind: 'ok',
        text: hasPassword
          ? 'Password changed. Other devices have been signed out.'
          : isPlaceholderEmail(me?.email)
            ? 'Password set. Add your email above to also sign in with email and password.'
            : 'Password set. You can now also sign in with your email.',
      });
      setHasPassword(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwMsg({ kind: 'error', text: (err as Error).message?.startsWith('API Error') ? 'Could not update your password. Try again.' : (err as Error).message });
    } finally {
      setSavingPw(false);
    }
  }

  async function addEmail(e: FormEvent) {
    e.preventDefault();
    const value = newEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value)) return setEmailMsg({ kind: 'error', text: 'Enter a valid email, e.g. name@example.com' });
    setSavingEmail(true);
    setEmailMsg(null);
    try {
      const res = await apiCall('/auth/add-email', { method: 'POST', body: JSON.stringify({ email: value }) });
      setMe((m) => (m ? { ...m, email: value, emailVerified: false } : m));
      setNewEmail('');
      setEmailMsg({ kind: 'ok', text: res?.message ?? 'Email added. Check your inbox to confirm it.' });
    } catch (err) {
      setEmailMsg({ kind: 'error', text: (err as Error).message?.startsWith('API Error') ? 'Could not add the email. Try again.' : (err as Error).message });
    } finally {
      setSavingEmail(false);
    }
  }

  async function deleteAccount() {
    if (deleteWord !== 'DELETE') return;
    setDeleting(true);
    setDeleteError('');
    try {
      await apiCall('/users/me/delete', { method: 'POST', body: JSON.stringify({ confirm: 'DELETE' }) });
      localStorage.removeItem('auth_token');
      router.push('/?account=deleted');
    } catch {
      setDeleteError('Could not delete your account. Try again or contact support.');
      setDeleting(false);
    }
  }

  if (!signedIn) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Header />
        <section className="max-w-xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Sign in to manage your account</h1>
          <Link href="/auth?next=/account" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md">
            Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-slate-800 via-indigo-800 to-purple-800 text-white">
        <HeroBackdrop />
        <div className="max-w-3xl mx-auto px-4 py-10">
          <p className="text-sm text-indigo-200">Account</p>
          <h1 className="mt-1 text-3xl font-bold">Account settings</h1>
          <p className="mt-2 text-indigo-100">Your profile, sign-in details and privacy.</p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {!me ? (
          <div className="flex justify-center py-16 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
        ) : (
          <>
            <Card icon={UserRound} title="Profile">
              <form onSubmit={saveProfile} className="space-y-4">
                <label className="block">
                  <span className="text-sm font-semibold text-gray-700">Display name</span>
                  <input value={displayName} maxLength={100} onChange={(e) => setDisplayName(e.target.value)} className={inputClass} />
                  <span className="mt-1 block text-xs text-gray-500">Buyers see this on your ads and in chat.</span>
                </label>
                <label className="block">
                  <span className="text-sm font-semibold text-gray-700">About you <span className="font-normal text-gray-400">(optional)</span></span>
                  <textarea value={bio} rows={3} maxLength={1000} onChange={(e) => setBio(e.target.value)} className={inputClass} />
                </label>
                <button disabled={savingProfile} className="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                  {savingProfile ? 'Saving…' : 'Save profile'}
                </button>
                {profileMsg && <Notice kind={profileMsg.kind}>{profileMsg.text}</Notice>}
              </form>
            </Card>

            <Card icon={KeyRound} title="Sign-in and security" tone="from-emerald-500 to-teal-500">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-gray-50 p-4">
                  <dt className="flex items-center gap-2 text-sm text-gray-500"><Phone className="h-4 w-4" aria-hidden="true" /> Mobile</dt>
                  <dd className="mt-1 flex items-center gap-2 font-semibold text-gray-900">
                    {me.phone || 'Not added'}
                    {me.phone && me.phoneVerified && <BadgeCheck className="h-4 w-4 text-emerald-600" aria-label="Verified" />}
                  </dd>
                </div>
                <div className="rounded-2xl bg-gray-50 p-4">
                  <dt className="flex items-center gap-2 text-sm text-gray-500"><Mail className="h-4 w-4" aria-hidden="true" /> Email</dt>
                  <dd className="mt-1 flex items-center gap-2 font-semibold text-gray-900 break-all">
                    {isPlaceholderEmail(me.email) ? 'Not added' : me.email}
                    {!isPlaceholderEmail(me.email) && me.emailVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Verified" />}
                  </dd>
                  {!isPlaceholderEmail(me.email) && !me.emailVerified && (
                    <Link href={`/verify-email?email=${encodeURIComponent(me.email ?? '')}`} className="mt-1 inline-block text-sm font-semibold text-blue-700 hover:underline">Verify email</Link>
                  )}
                </div>
              </dl>
              {isPlaceholderEmail(me.email) && (
                <form onSubmit={addEmail} className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
                  <label className="block">
                    <span className="text-sm font-semibold text-gray-800">Add your email</span>
                    <span className="block text-xs text-gray-600">Get account emails, and sign in with a password or reset it if you lose your phone.</span>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input type="email" inputMode="email" autoComplete="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="name@example.com" className={`${inputClass} mt-0 sm:flex-1`} />
                      <button disabled={savingEmail} className="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{savingEmail ? 'Adding…' : 'Add email'}</button>
                    </div>
                  </label>
                  {emailMsg && <Notice kind={emailMsg.kind}>{emailMsg.text}</Notice>}
                </form>
              )}
              {emailMsg && !isPlaceholderEmail(me.email) && <Notice kind={emailMsg.kind}>{emailMsg.text}</Notice>}
              <p className="mt-3 text-xs text-gray-500">To change your mobile number or email, contact support from the Help page.</p>

              <form onSubmit={savePassword} className="mt-6 space-y-4 border-t border-gray-100 pt-6">
                <h3 className="font-semibold text-gray-900">{hasPassword ? 'Change password' : 'Set a password'}</h3>
                {!hasPassword && <p className="text-sm text-gray-600">You sign in with a code sent to your mobile. A password lets you also sign in with your email.</p>}
                {hasPassword && (
                  <label className="block">
                    <span className="text-sm font-semibold text-gray-700">Current password</span>
                    <input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputClass} />
                  </label>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-semibold text-gray-700">New password</span>
                    <input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} />
                  </label>
                  <label className="block">
                    <span className="text-sm font-semibold text-gray-700">Repeat new password</span>
                    <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} />
                  </label>
                </div>
                <p className="text-xs text-gray-500">At least 8 characters, not a common password or your own email or number. A few words together works well.</p>
                <button disabled={savingPw} className="rounded-xl bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                  {savingPw ? 'Saving…' : hasPassword ? 'Change password' : 'Set password'}
                </button>
                {pwMsg && <Notice kind={pwMsg.kind}>{pwMsg.text}</Notice>}
              </form>
            </Card>

            <Card icon={ShieldCheck} title="Account type and trade licence" tone="from-amber-500 to-orange-600">
              <p className="text-sm text-gray-600">Individual, Business or Employer. Business sellers must upload a valid UAE trade licence before posting ads.</p>
              <Link href="/account/employer" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                Manage account type and licence <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>

            <PhoneContactCard me={me} onChange={(v) => setMe({ ...me, showPhoneContact: v })} />

            <Card icon={Bell} title="Notifications and alerts" tone="from-amber-500 to-orange-500">
              <ul className="grid gap-2 sm:grid-cols-3">
                {[
                  ['/notifications', 'Notifications'],
                  ['/saved-searches', 'Saved searches'],
                  ['/wishlist', 'Saved items'],
                ].map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3 font-medium text-gray-800 hover:bg-amber-50">
                      {label} <ArrowRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            <DownloadDataCard />

            <section className="rounded-3xl bg-white p-6 shadow-xs ring-1 ring-red-100">
              <h2 className="flex items-center gap-3 text-lg font-bold text-red-700">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white"><Trash2 className="h-4 w-4" aria-hidden="true" /></span>
                Delete account
              </h2>
              <div className="mt-4 rounded-2xl bg-red-50 p-4 text-sm text-red-900">
                <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" aria-hidden="true" /> This cannot be undone.</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>Your name, mobile, email, photo and bio are removed.</li>
                  <li>All your ads are taken down.</li>
                  <li>Your saved items, saved searches and notifications are deleted.</li>
                  <li>Messages you sent stay with the people you sent them to, shown as from &quot;Deleted user&quot;.</li>
                </ul>
              </div>
              <label className="mt-4 block">
                <span className="text-sm font-semibold text-gray-700">Type DELETE to confirm</span>
                <input value={deleteWord} onChange={(e) => setDeleteWord(e.target.value)} autoComplete="off" className={inputClass} />
              </label>
              <button
                type="button"
                onClick={deleteAccount}
                disabled={deleteWord !== 'DELETE' || deleting}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 font-semibold text-white hover:bg-red-700 disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" /> {deleting ? 'Deleting…' : 'Delete my account'}
              </button>
              {deleteError && <Notice kind="error">{deleteError}</Notice>}
            </section>
          </>
        )}
      </div>
      <Footer />
    </main>
  );
}
