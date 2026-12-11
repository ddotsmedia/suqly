'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Copy, Gift, Share2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { SITE_URL } from '@/lib/site';

type Stats = { code: string; invited: number; posted: number; credits: number };

export default function InvitePage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) { setSignedOut(true); return; } // eslint-disable-line react-hooks/set-state-in-effect -- read once on mount
    apiCall('/referrals/me').then((r) => setStats(r.data)).catch(() => setSignedOut(true));
  }, []);

  const link = stats ? `${SITE_URL}/r/${stats.code}` : '';
  const text = `I buy and sell on Suqly, the free UAE marketplace. Join with my link: ${link}`;
  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="mx-auto max-w-xl px-4 py-10">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-gray-900"><Gift className="h-7 w-7 text-fuchsia-600" aria-hidden="true" /> Invite friends</h1>
        <p className="mt-2 text-gray-600">Share your link. When a friend joins and posts their first ad, you get a free bump: your ad moves back to the top of its category.</p>
        {signedOut && <p className="mt-6 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100"><Link href="/auth?next=/invite" className="font-semibold text-indigo-600">Sign in</Link> to get your invite link.</p>}
        {stats && (
          <>
            <div className="mt-6 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100">
              <p className="text-sm font-semibold text-gray-700">Your link</p>
              <p className="mt-1 break-all rounded-xl bg-gray-50 px-3 py-2 font-mono text-sm text-gray-900">{link}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={copy} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 py-2.5 font-semibold text-gray-800"><Copy className="h-4 w-4" aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>
                <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-600 py-2.5 font-semibold text-white"><Share2 className="h-4 w-4" aria-hidden="true" />WhatsApp</a>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[['Joined', stats.invited], ['Posted an ad', stats.posted], ['Bumps to use', stats.credits]].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-white p-3 shadow-xs ring-1 ring-gray-100"><dt className="text-xs text-gray-500">{k}</dt><dd className="text-2xl font-bold text-gray-900">{v}</dd></div>
              ))}
            </dl>
            {stats.credits > 0 && <p className="mt-4 text-sm text-gray-700">Use your bumps from <Link href="/seller/dashboard" className="font-semibold text-indigo-600">My ads</Link>.</p>}
          </>
        )}
      </section>
      <Footer />
    </main>
  );
}
