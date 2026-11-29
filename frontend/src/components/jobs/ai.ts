'use client';

import { useEffect, useState } from 'react';
import { apiCall } from '@/lib/api';

// Whether the AI job tools are switched on (server has an AI key and budget).
let cached: Promise<boolean> | null = null;
export function useAiJobs(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    cached ??= apiCall('/settings/features').then((r) => !!r.data?.aiJobs).catch(() => false);
    let live = true;
    cached.then((v) => live && setOn(v));
    return () => {
      live = false;
    };
  }, []);
  return on;
}

export async function aiJobs<T>(path: string, body: Record<string, unknown> = {}): Promise<T> {
  try {
    const r = await apiCall(`/ai/jobs/${path}`, { method: 'POST', body: JSON.stringify(body) });
    return r.data as T;
  } catch (e) {
    const m = (e as Error).message;
    throw new Error(m.startsWith('API Error') ? 'AI help could not answer right now. Try again.' : m);
  }
}

export const AI_NOTE = 'Made by AI from the details on Suqly. Check it before you use it.';
