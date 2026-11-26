'use client';

import { useQuery } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { adminFetch } from '@/lib/admin/api';

type Usage = { enabled: boolean; model: string; monthlyCapUsd: number; perDay: number; usd: number; drafts: number };

// This month's "Start from photos" spending against the cap set on the server.
export default function AiUsageNote() {
  const q = useQuery({ queryKey: ['admin', 'ai-usage'], queryFn: () => adminFetch<{ data: Usage }>('/admin/ai-usage').then((r) => r.data) });
  const u = q.data;
  if (!u) return null;
  const pct = u.monthlyCapUsd ? Math.min(100, Math.round((u.usd / u.monthlyCapUsd) * 100)) : 0;
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Sparkles className="h-4 w-4 text-indigo-500" aria-hidden="true" /> AI ad drafts this month</p>
      {u.enabled ? (
        <>
          <p className="mt-1 text-sm text-slate-600">
            {u.drafts} draft{u.drafts === 1 ? '' : 's'} · ${u.usd.toFixed(3)} of the ${u.monthlyCapUsd.toFixed(2)} monthly cap · {u.perDay} per member per day · {u.model}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Share of monthly AI cap used">
            <div className={`h-full ${pct >= 90 ? 'bg-rose-500' : 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
          </div>
        </>
      ) : (
        <p className="mt-1 text-sm text-slate-600">Off. Add ANTHROPIC_API_KEY to the server settings to turn on &ldquo;Start from photos&rdquo; (cap: AI_MONTHLY_CAP_USD, default $5).</p>
      )}
    </div>
  );
}
