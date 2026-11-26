'use client';

import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { apiCall } from '@/lib/api';

export type AiDraft = {
  title: string;
  description: string;
  category: string;
  condition: 'new' | 'like-new' | 'used' | null;
  attributes: Record<string, string | number | boolean>;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// "Start from photos": up to 3 photos go to the API, which suggests the ad's wording and details.
// Only shown when the server has it switched on; the seller always reviews and edits the result.
export default function AiPhotoDraft({ onDraft }: { onDraft: (draft: AiDraft, files: File[]) => void }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    apiCall('/settings/features').then((r) => setEnabled(!!r.data?.aiDraft)).catch(() => setEnabled(false));
  }, []);
  if (!enabled) return null;

  async function choose(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith('image/')).slice(0, 3);
    if (!files.length) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      files.forEach((f) => form.append('files', f));
      const res = await fetch(`${API_URL}/listings/ai/draft`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token') ?? ''}` },
        body: form,
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(typeof body?.error === 'string' ? body.error : typeof body?.message === 'string' ? body.message : 'Could not read the photos. Please fill in the ad yourself.');
      onDraft(body.data as AiDraft, files);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="rounded-2xl bg-linear-to-br from-violet-50 to-indigo-50 p-4 ring-1 ring-indigo-100">
      <p className="flex items-center gap-2 font-semibold text-indigo-900"><Sparkles className="h-5 w-5" aria-hidden="true" /> Start from photos</p>
      <p className="mt-1 text-sm text-indigo-900/80">Choose up to 3 photos and we suggest the title, description and details. You can change everything before posting.</p>
      <label className={`mt-3 inline-flex cursor-pointer items-center rounded-xl px-4 py-2.5 text-sm font-semibold ${busy ? 'pointer-events-none bg-gray-200 text-gray-500' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
        {busy ? 'Reading your photos…' : 'Choose photos'}
        <input ref={input} type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => choose(e.target.files)} />
      </label>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
