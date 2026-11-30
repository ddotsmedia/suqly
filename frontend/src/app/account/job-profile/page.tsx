'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, Download, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { EMIRATES } from '@/lib/site';
import { downloadCv, JobProfile, kb, uploadCv, VISA_STATUSES } from '@/lib/jobs';
import AiCvTools from '@/components/jobs/AiCvTools';
import HeroBackdrop from '@/components/HeroBackdrop';

const input = 'mt-1.5 w-full rounded-lg border-2 border-gray-200 px-3 py-2.5 text-sm outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
const label = 'block text-sm font-medium text-gray-800';

function JobProfileForm() {
  const router = useRouter();
  // Where to go after saving, e.g. back to the job the person was applying for.
  const next = useSearchParams().get('next');
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
  const [signedIn, setSignedIn] = useState(true);
  const [profile, setProfile] = useState<JobProfile | null | undefined>(undefined);
  const [form, setForm] = useState({ fullName: '', headline: '', emirate: '', experienceYears: '', visaStatus: '', skills: '', summary: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      setSignedIn(false);
      return;
    }
    apiCall('/job-applications/profile')
      .then((r) => {
        const p: JobProfile | null = r.data ?? null;
        setProfile(p);
        if (p) {
          setForm({
            fullName: p.fullName ?? '', headline: p.headline ?? '', emirate: p.emirate ?? '', experienceYears: p.experienceYears?.toString() ?? '',
            visaStatus: p.visaStatus ?? '', skills: p.skills ?? '', summary: p.summary ?? '',
          });
        }
      })
      .catch(() => {
        setProfile(null);
        setMsg({ ok: false, text: 'Could not load your job profile. Refresh to try again.' });
      });
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const r = await apiCall('/job-applications/profile', { method: 'PUT', body: JSON.stringify(form) });
      setProfile(r.data);
      setMsg({ ok: true, text: safeNext ? 'Profile saved. Taking you back to the job…' : 'Profile saved. You can now apply for jobs with one tap.' });
      if (safeNext && (r.data?.cv || r.data?.summary)) setTimeout(() => router.push(safeNext), 900);
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message.startsWith('API Error') ? 'Could not save. Try again.' : (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function onCv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setMsg({ ok: false, text: 'The CV must be 2 MB or smaller.' });
    setUploading(true);
    setMsg(null);
    try {
      setProfile(await uploadCv(file));
      setMsg({ ok: true, text: 'CV uploaded.' });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setUploading(false);
    }
  }

  async function removeCv() {
    try {
      const r = await apiCall('/job-applications/profile/cv', { method: 'DELETE' });
      setProfile(r.data);
    } catch {
      setMsg({ ok: false, text: 'Could not remove the CV. Try again.' });
    }
  }

  if (!signedIn) {
    return (
      <section className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Sign in to create your job profile</h1>
        <Link href="/auth?next=/account/job-profile" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md">
          Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-linear-to-br from-indigo-600 via-blue-600 to-cyan-500 text-white">
        <HeroBackdrop />
        <div className="max-w-3xl mx-auto px-4 py-10 flex items-center gap-4">
          <span className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
            <BriefcaseBusiness className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-3xl font-bold">My job profile</h1>
            <p className="mt-1 text-blue-50">Fill this in once. It&apos;s sent with every job you apply for on Suqly.</p>
          </div>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 py-8">
        {profile === undefined ? (
          <div className="flex justify-center py-16 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
        ) : (
          <form onSubmit={save} className="space-y-5 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:p-7">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className={label}>Full name *</span>
                <input required minLength={2} maxLength={80} value={form.fullName} onChange={set('fullName')} className={input} autoComplete="name" />
              </label>
              <label className="sm:col-span-2">
                <span className={label}>Headline</span>
                <input maxLength={120} value={form.headline} onChange={set('headline')} placeholder="e.g. Accountant with ACCA, 5 years in audit" className={input} />
              </label>
              <label>
                <span className={label}>Where you live</span>
                <select value={form.emirate} onChange={set('emirate')} className={input}>
                  <option value="">Choose…</option>
                  {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
                </select>
              </label>
              <label>
                <span className={label}>Years of experience</span>
                <input type="number" min={0} max={50} inputMode="numeric" value={form.experienceYears} onChange={set('experienceYears')} className={input} />
              </label>
              <label className="sm:col-span-2">
                <span className={label}>Visa status</span>
                <select value={form.visaStatus} onChange={set('visaStatus')} className={input}>
                  <option value="">Choose…</option>
                  {Object.entries(VISA_STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label className="sm:col-span-2">
                <span className={label}>Skills</span>
                <input maxLength={300} value={form.skills} onChange={set('skills')} placeholder="e.g. Excel, SAP, VAT returns, Arabic" className={input} />
              </label>
              <label className="sm:col-span-2">
                <span className={label}>About you</span>
                <textarea maxLength={2000} rows={5} value={form.summary} onChange={set('summary')} placeholder="Your experience, what you're looking for, and when you can start." className={input} />
                <span className="mt-1 block text-xs text-gray-500">Employers see this with your application. Add a CV, a summary, or both.</span>
              </label>
            </div>

            <div className="rounded-xl border-2 border-dashed border-gray-200 p-4">
              <p className="text-sm font-medium text-gray-800">CV (PDF, up to 2 MB)</p>
              {profile?.cv ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-2 text-sm text-gray-700"><FileText className="h-4 w-4 text-gray-400" aria-hidden="true" /> {profile.cv.fileName} · {kb(profile.cv.sizeBytes)}</span>
                  <button type="button" onClick={() => downloadCv(profile.cv!.id, profile.cv!.fileName).catch(() => setMsg({ ok: false, text: 'Could not download the CV.' }))} className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
                    <Download className="h-4 w-4" aria-hidden="true" /> Download
                  </button>
                  <button type="button" onClick={() => fileRef.current?.click()} className="text-sm font-medium text-blue-600 hover:underline">Replace</button>
                  <button type="button" onClick={removeCv} className="inline-flex items-center gap-1 text-sm font-medium text-red-600 hover:underline">
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!profile || uploading}
                  onClick={() => fileRef.current?.click()}
                  className="mt-2 inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />} Upload CV
                </button>
              )}
              {profile?.cv && (
                <AiCvTools
                  onFill={(f) => {
                    setForm((cur) => ({
                      ...cur,
                      fullName: f.fullName || cur.fullName,
                      headline: f.headline || cur.headline,
                      experienceYears: f.experienceYears != null ? String(f.experienceYears) : cur.experienceYears,
                      skills: f.skills || cur.skills,
                      summary: f.summary || cur.summary,
                    }));
                    setMsg({ ok: true, text: 'Filled from your CV. Check the details, then press Save profile.' });
                  }}
                />
              )}
              {!profile && <p className="mt-2 text-xs text-gray-500">Save your profile first, then add your CV.</p>}
              <p className="mt-2 text-xs text-gray-500">Your CV is private: only you and employers you apply to can download it.</p>
              <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={onCv} />
            </div>

            {msg && <p role={msg.ok ? 'status' : 'alert'} className={`rounded-lg px-4 py-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Save profile
              </button>
              <Link href="/account/applications" className="text-sm font-medium text-blue-600 hover:underline">My job applications</Link>
              {safeNext && <Link href={safeNext} className="text-sm font-medium text-gray-600 hover:underline">Back to the job</Link>}
            </div>
          </form>
        )}
      </section>
    </>
  );
}

export default function JobProfilePage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <Suspense>
        <JobProfileForm />
      </Suspense>
      <Footer />
    </main>
  );
}
