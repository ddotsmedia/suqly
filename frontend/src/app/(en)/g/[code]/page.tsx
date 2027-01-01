import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { API_URL } from '@/lib/site';

// Short group link: suqly.com/g/<code> opens the chosen page with ?g=<code>.
export const metadata: Metadata = { title: 'Opening Suqly', robots: { index: false, follow: false } };

export default async function GroupLinkPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[a-z0-9-]{2,30}$/.test(code)) redirect('/');
  let path = '/';
  try {
    const res = await fetch(`${API_URL}/track/open`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, count: false }),
      next: { revalidate: 300 },
      cache: 'force-cache',
    });
    const p = (await res.json())?.data?.path;
    if (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//')) path = p;
  } catch { /* fall back to the home page */ }
  redirect(`${path}${path.includes('?') ? '&' : '?'}g=${code}`);
}
