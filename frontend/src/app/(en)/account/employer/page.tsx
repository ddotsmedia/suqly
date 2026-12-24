'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, Building2, Clock, Loader2, XCircle } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { EMIRATES } from '@/lib/site';
import { EmployerProfile, saveEmployer } from '@/lib/jobs';
import HeroBackdrop from '@/components/HeroBackdrop';
import AccountTypePicker, { type SellerType } from '@/components/AccountTypePicker';
import { safeNextPath } from '@/lib/safe-next';

const label = 'block text-sm font-medium text-gray-800';
const input = 'mt-1.5 w-full rounded-lg border-2 border-gray-200 px-3 py-2 outline-hidden focus:border-blue-500';

function StatusBox({ p, business }: { p: EmployerProfile; business: boolean }) {
  if (p.status === 'approved' && business) {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
        <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p><span className="font-semibold">Trade licence verified.</span> You can post ads as a business.</p>
      </div>
    );
  }
  if (p.status === 'approved') {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
        <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p><span className="font-semibold">Verified employer.</span> Your job ads show the badge. <Link href={`/companies/${p.slug}`} className="font-semibold underline">See your company page</Link></p>
      </div>
    );
  }
  if (p.status === 'rejected') {
    return (
      <div className="flex items-start gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-900 ring-1 ring-rose-200">
        <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p><span className="font-semibold">Not approved.</span> {p.reviewNote} Update the details or upload a clearer licence, then save to send it again.{business && ' Until then you cannot post ads as a business.'}</p>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
      <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p><span className="font-semibold">Waiting for review.</span> Our team checks the trade licence, usually within one working day.{business && ' You can post ads meanwhile.'}</p>
    </div>
  );
}

export default function EmployerPage() {
  const [signedIn, setSignedIn] = useState(true);
  const [profile, setProfile] = useState<EmployerProfile | null | undefined>(undefined);
  const [form, setForm] = useState({ companyName: '', licenceNumber: '', emirate: '', website: '', about: '' });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [me, setMe] = useState<{ id: number; sellerType: SellerType } | null>(null);
  const [typeMsg, setTypeMsg] = useState('');
  const [next, setNext] = useState<string | null>(null);
  const business = me?.sellerType === 'business';

  useEffect(() => {
    let token: string | null = null;
    try { token = localStorage.getItem('auth_token'); } catch { /* blocked */ }
    if (!token) {
      queueMicrotask(() => setSignedIn(false));
      return;
    }
    const q = new URLSearchParams(window.location.search);
    if (q.get('next')) setNext(safeNextPath(q.get('next')));
    apiCall('/users/me')
      .then((r) => setMe({ id: r.data.id, sellerType: (r.data.sellerType as SellerType) || 'individual' }))
      .catch(() => {});
    apiCall('/employers/me')
      .then((r) => {
        const p: EmployerProfile | null = r.data ?? null;
        setProfile(p);
        if (p) setForm({ companyName: p.companyName, licenceNumber: p.licenceNumber, emirate: p.emirate ?? '', website: p.website ?? '', about: p.about ?? '' });
      })
      .catch(() => setProfile(null));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (file && file.size > 3 * 1024 * 1024) return setMsg({ ok: false, text: 'The licence file must be 3 MB or smaller.' });
    setBusy(true);
    setMsg(null);
    try {
      const p = await saveEmployer(form, file);
      setProfile(p);
      setFile(null);
      setMsg({ ok: true, text: p.status === 'pending' ? 'Saved. We’ll check your licence and let you know.' : 'Saved.' });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function changeType(t: SellerType) {
    if (!me || t === me.sellerType) return;
    const old = me.sellerType;
    setMe({ ...me, sellerType: t });
    setTypeMsg('');
    try {
      await apiCall(`/users/${me.id}`, { method: 'PUT', body: JSON.stringify({ sellerType: t }) });
      setTypeMsg('Saved.');
    } catch (err) {
      setMe({ ...me, sellerType: old });
      setTypeMsg((err as Error).message || 'Could not save. Please try again.');
    }
  }

  const licenceReady = profile && profile.status !== 'rejected';

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      {!signedIn ? (
        <section className="max-w-xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Sign in to set up your company</h1>
          <Link href="/auth?next=/account/employer" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md">
            Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <>
          <section className="relative isolate overflow-hidden bg-linear-to-br from-sky-700 via-blue-600 to-indigo-600 text-white">
        <HeroBackdrop />
            <div className="max-w-3xl mx-auto px-4 py-10 flex items-center gap-4">
              <span className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
                <Building2 className="h-7 w-7" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-3xl font-bold">{business ? 'Business & trade licence' : 'Company profile'}</h1>
                <p className="mt-1 text-blue-50">
                  {business
                    ? 'Business sellers must upload a valid UAE trade licence before posting ads. You can post as soon as it is uploaded; our team then checks it.'
                    : <>Verify your trade licence to get a &ldquo;Verified employer&rdquo; badge on your job ads and a company page.</>}
                </p>
              </div>
            </div>
          </section>
          <section className="max-w-3xl mx-auto px-4 py-8 space-y-5">
            {profile === undefined ? (
              <div className="flex justify-center py-16 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
            ) : (
              <>
                {me && (
                  <div className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:p-7">
                    <AccountTypePicker value={me.sellerType} onChange={changeType} />
                    {typeMsg && <p role="status" className="mt-2 text-sm text-gray-700">{typeMsg}</p>}
                    {me.sellerType === 'individual' && <p className="mt-2 text-sm text-gray-600">Individuals selling their own items do not need a trade licence.</p>}
                  </div>
                )}
                {profile && <StatusBox p={profile} business={business} />}
                {next && (!business || licenceReady) && (
                  <Link href={next} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
                    Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
                <form onSubmit={save} className="space-y-5 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:p-7">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="sm:col-span-2">
                      <span className={label}>Company name (as on the trade licence) *</span>
                      <input required value={form.companyName} maxLength={120} onChange={set('companyName')} className={input} />
                    </label>
                    <label>
                      <span className={label}>Trade licence number *</span>
                      <input required value={form.licenceNumber} maxLength={40} onChange={set('licenceNumber')} className={input} />
                    </label>
                    <label>
                      <span className={label}>Emirate</span>
                      <select value={form.emirate} onChange={set('emirate')} className={input}>
                        <option value="">Choose</option>
                        {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
                      </select>
                    </label>
                    <label className="sm:col-span-2">
                      <span className={label}>Website (optional)</span>
                      <input value={form.website} maxLength={200} placeholder="www.example.ae" onChange={set('website')} className={input} />
                    </label>
                    <label className="sm:col-span-2">
                      <span className={label}>About the company (optional)</span>
                      <textarea value={form.about} maxLength={2000} rows={4} onChange={set('about')} placeholder="What you do, how many people work there, where you are." className={input} />
                    </label>
                    <label className="sm:col-span-2">
                      <span className={label}>Trade licence copy {profile ? '(upload again only if it changed)' : '*'}</span>
                      <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1.5 block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-900 file:px-3 file:py-2 file:font-semibold file:text-white" />
                      <span className="mt-1 block text-xs text-gray-500">PDF, JPG or PNG, up to 3 MB. Only Suqly staff see it. {profile?.licenceFileName && `Current file: ${profile.licenceFileName}`}</span>
                    </label>
                  </div>
                  <p className="text-xs text-gray-500">Changing the company name, licence number or file sends the profile for review again.</p>
                  {msg && <p role={msg.ok ? 'status' : 'alert'} className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
                  <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} {profile ? 'Save' : 'Send for verification'}
                  </button>
                </form>
              </>
            )}
          </section>
        </>
      )}
      <Footer />
    </main>
  );
}
