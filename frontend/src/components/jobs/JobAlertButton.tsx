'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Bell, Check, Loader2 } from 'lucide-react';
import { createSavedSearch } from '@/lib/api';
import { EMIRATES } from '@/lib/site';
import { JOB_SECTORS } from '@/lib/verticals';

// "Get job alerts" on the jobs list: saves the current filters as a daily alert
// (in-app notification, plus email when the account has one).
export default function JobAlertButton({ filters }: { filters: Record<string, string> }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'signin' | 'error'>('idle');
  const sector = JOB_SECTORS[filters.sector as keyof typeof JOB_SECTORS];
  const emirate = EMIRATES.find((e) => e.slug === filters.emirate)?.name;
  const name = `${sector ?? 'All'} jobs${emirate ? ` in ${emirate}` : ''}${filters.walkIn === 'true' ? ' (walk-in)' : ''}`.slice(0, 120);

  async function save() {
    let token: string | null = null;
    try { token = localStorage.getItem('auth_token'); } catch { /* blocked */ }
    if (!token) return setState('signin');
    setState('busy');
    try {
      const { sort: _sort, ...rest } = filters;
      await createSavedSearch(name, {}, { ...rest, category: 'jobs' }, true, 'daily');
      setState('done');
    } catch {
      setState('error');
    }
  }

  if (state === 'done') return <Link href="/saved-searches" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200"><Check className="h-4 w-4" aria-hidden="true" /> Alert on: {name}</Link>;
  if (state === 'signin') return <Link href={`/auth?next=${encodeURIComponent('/jobs')}`} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-sky-700 ring-1 ring-sky-200">Sign in to get job alerts</Link>;
  return (
    <button type="button" onClick={save} disabled={state === 'busy'} title={`Daily alert for ${name}`} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60">
      {state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Bell className="h-4 w-4" aria-hidden="true" />} {state === 'error' ? 'Try again' : 'Get job alerts'}
    </button>
  );
}
