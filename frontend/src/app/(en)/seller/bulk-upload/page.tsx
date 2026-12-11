'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
type Problem = { row: number; error: string };
type Check = { total: number; valid: number; problems: Problem[]; preview: { row: number; title: string; category: string; price: string; emirate: string }[] };
type Done = { total: number; created: { row: number; id: number; status: string }[]; problems: Problem[] };

async function send(file: File, query: string) {
  const form = new FormData();
  form.append('file', file);
  const token = localStorage.getItem('auth_token');
  const res = await fetch(`${API_URL}/listings/import/csv${query}`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  const body = await res.json().catch(() => null);
  if (res.status === 401) throw new Error('Please sign in again.');
  if (!res.ok) throw new Error(typeof body?.error === 'string' ? body.error : 'Upload failed. Check the file and try again.');
  return body.data;
}

export default function BulkUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<Check | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [busy, setBusy] = useState<'' | 'check' | 'draft' | 'publish'>('');
  const [error, setError] = useState('');

  async function run(kind: 'check' | 'draft' | 'publish') {
    if (!file) return;
    setBusy(kind);
    setError('');
    try {
      if (kind === 'check') {
        setDone(null);
        setCheck(await send(file, '?check=1'));
      } else {
        setDone(await send(file, kind === 'publish' ? '?publish=1' : ''));
        setCheck(null);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="mx-auto max-w-3xl px-4 py-10">
        <Link href="/seller/dashboard" className="text-sm font-semibold text-indigo-600">← Seller dashboard</Link>
        <h1 className="mt-2 flex items-center gap-2 text-3xl font-bold text-gray-900"><FileSpreadsheet className="h-7 w-7 text-emerald-600" aria-hidden="true" /> Bulk upload</h1>
        <p className="mt-2 text-gray-600">For dealers, agents and shops: post up to 100 ads at once from a spreadsheet. Add photos afterwards from your dashboard.</p>

        <ol className="mt-6 space-y-4">
          <li className="rounded-2xl bg-white p-5 ring-1 ring-gray-100">
            <p className="font-semibold text-gray-900">1. Download the template</p>
            <p className="mt-1 text-sm text-gray-600">Open it in Excel or Google Sheets. Keep the first line. Fill only the columns that apply: cars use make to bodyType, property uses purpose to furnished, jobs use company to visa.</p>
            <a href={`${API_URL}/listings/import/csv/template`} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white"><Download className="h-4 w-4" aria-hidden="true" /> Template (CSV)</a>
          </li>
          <li className="rounded-2xl bg-white p-5 ring-1 ring-gray-100">
            <p className="font-semibold text-gray-900">2. Save as CSV and choose the file</p>
            <input type="file" accept=".csv,text/csv" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setCheck(null); setDone(null); setError(''); }} className="mt-3 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:font-semibold file:text-emerald-800" />
            <button type="button" disabled={!file || !!busy} onClick={() => run('check')} className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy === 'check' ? 'Checking…' : 'Check the file'}</button>
          </li>
        </ol>

        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {check && (
          <div className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-gray-100" aria-live="polite">
            <p className="font-semibold text-gray-900">3. {check.valid} of {check.total} ads are ready{check.problems.length ? `, ${check.problems.length} need fixing` : ''}</p>
            {check.problems.length > 0 && (
              <ul className="mt-2 max-h-56 space-y-1 overflow-auto text-sm">
                {check.problems.map((p) => <li key={`${p.row}-${p.error}`} className="rounded-lg bg-amber-50 px-3 py-1.5 text-amber-900">Row {p.row}: {p.error}</li>)}
              </ul>
            )}
            {check.preview.length > 0 && (
              <ul className="mt-3 divide-y divide-gray-100 text-sm">
                {check.preview.map((p) => <li key={p.row} className="flex justify-between gap-3 py-1.5"><span className="truncate">{p.title}</span><span className="shrink-0 text-gray-500">{p.category} · {p.emirate}</span></li>)}
              </ul>
            )}
            {check.valid > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" disabled={!!busy} onClick={() => run('draft')} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 disabled:opacity-50"><Upload className="h-4 w-4" aria-hidden="true" /> {busy === 'draft' ? 'Saving…' : `Save ${check.valid} as drafts`}</button>
                <button type="button" disabled={!!busy} onClick={() => run('publish')} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Upload className="h-4 w-4" aria-hidden="true" /> {busy === 'publish' ? 'Publishing…' : `Publish ${check.valid} now`}</button>
              </div>
            )}
            <p className="mt-2 text-xs text-gray-500">Rows with problems are skipped. Fix them in the sheet and upload again.</p>
          </div>
        )}

        {done && (
          <div className="mt-6 rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200" role="status">
            <p className="flex items-center gap-2 font-semibold text-emerald-900"><CheckCircle2 className="h-5 w-5" aria-hidden="true" /> {done.created.length} ad{done.created.length === 1 ? '' : 's'} {done.created.some((c) => c.status === 'active') ? 'published' : 'saved as drafts'}</p>
            {done.problems.length > 0 && <ul className="mt-2 space-y-1 text-sm text-amber-900">{done.problems.map((p) => <li key={`${p.row}-${p.error}`}>Row {p.row}: {p.error}</li>)}</ul>}
            <Link href="/seller/dashboard" className="mt-3 inline-block font-semibold text-emerald-800 underline">Add photos from your dashboard</Link>
          </div>
        )}
      </section>
      <Footer />
    </main>
  );
}
