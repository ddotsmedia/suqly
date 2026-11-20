'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, ExternalLink, MessageCircle, RefreshCw } from 'lucide-react';
import { adminFetch, qs } from '@/lib/admin/api';
import { label } from '@/lib/admin/format';
import { SITE_URL } from '@/lib/site';
import { Btn, Card, Empty, ErrorNote, Loading, PageHeader, Select } from '@/components/admin-panel/ui';

type Item = { id: number; title: string; price: number; category: string; emirate: string; link: string };
type Data = { items: Item[]; total: number; text: string };

const CATEGORIES: [string, string][] = [['', 'All categories'], ['jobs', 'Jobs'], ['motors', 'Motors'], ['property', 'Property'], ['goods', 'Goods'], ['services', 'Services'], ['businesses', 'Businesses']];
const EMIRATES: [string, string][] = [['', 'All emirates'], ['dubai', 'Dubai'], ['abudhabi', 'Abu Dhabi'], ['sharjah', 'Sharjah'], ['ajman', 'Ajman'], ['umm_al_quwain', 'Umm Al Quwain'], ['ras_al_khaimah', 'Ras Al Khaimah'], ['fujairah', 'Fujairah'], ['al_ain', 'Al Ain']];
const PERIODS: [string, string][] = [['24h', 'Last 24 hours'], ['3d', 'Last 3 days'], ['7d', 'Last 7 days']];
const LIMITS: [string, string][] = [['5', '5 ads'], ['10', '10 ads'], ['15', '15 ads'], ['20', '20 ads']];

export default function DigestPage() {
  const [f, setF] = useState({ category: 'jobs', emirate: 'dubai', period: '24h', limit: '10', photosOnly: '' });
  const [copied, setCopied] = useState(false);
  const q = useQuery({ queryKey: ['admin', 'digest', f], queryFn: () => adminFetch<{ data: Data }>(`/admin/digest${qs(f)}`).then((r) => r.data) });
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const text = q.data?.text ?? '';

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the text can still be selected by hand */
    }
  }

  return (
    <>
      <PageHeader
        title="WhatsApp digest"
        description="A ready-to-paste message of the newest ads for your WhatsApp groups. Links are short and tagged, so the visits show in Analytics."
        actions={<Btn onClick={() => q.refetch()} busy={q.isFetching}><RefreshCw className="h-4 w-4" /> Refresh</Btn>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Select label="Category" value={f.category} onChange={set('category')} options={CATEGORIES} />
        <Select label="Emirate" value={f.emirate} onChange={set('emirate')} options={EMIRATES} />
        <Select label="Period" value={f.period} onChange={set('period')} options={PERIODS} />
        <Select label="Number of ads" value={f.limit} onChange={set('limit')} options={LIMITS} />
        <label className="flex items-center gap-2 rounded-lg bg-white px-3 text-sm text-slate-700 ring-1 ring-inset ring-slate-300">
          <input type="checkbox" checked={f.photosOnly === '1'} onChange={(e) => set('photosOnly')(e.target.checked ? '1' : '')} /> With photos only
        </label>
      </div>
      {q.isLoading && <Loading />}
      {q.error && <ErrorNote error={q.error} />}
      {q.data && (
        <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
          <Card title={`Message preview · ${q.data.items.length} of ${q.data.total} new ad${q.data.total === 1 ? '' : 's'}`}>
            {!text ? (
              <Empty title="No new ads for this choice">Try a longer period, another emirate or all categories.</Empty>
            ) : (
              <>
                <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-[#e7ffdb] p-4 font-sans text-sm text-slate-800 ring-1 ring-emerald-200">{text}</pre>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn tone="primary" onClick={copy}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy message'}</Btn>
                  <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                    <MessageCircle className="h-4 w-4" /> Open in WhatsApp
                  </a>
                </div>
                <p className="mt-2 text-xs text-slate-500">{text.length.toLocaleString('en-US')} characters. Paste into each group; WhatsApp keeps the bold heading.</p>
              </>
            )}
          </Card>
          <Card title="Ads in this message">
            <ul className="divide-y divide-slate-100 text-sm">
              {q.data.items.map((it) => (
                <li key={it.id} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1 truncate">{it.title}</span>
                  <span className="shrink-0 text-xs text-slate-500">{label(it.emirate)}</span>
                  <a href={`${SITE_URL}/listings/${it.id}`} target="_blank" rel="noopener noreferrer" aria-label={`Open ad ${it.id}`} className="text-indigo-600"><ExternalLink className="h-3.5 w-3.5" /></a>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
