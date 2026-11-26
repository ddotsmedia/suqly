'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowLeft, BarChart3, Eye, Heart, Lightbulb, MessageCircle, Tag } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';

type Tip = { tone: 'warn' | 'info'; text: string; action?: 'edit' | 'bump' | 'republish' };
type Ad = {
  id: number; title: string; status: string; price: number; photos: number; ageDays: number;
  views: number; viewsPerDay: number; enquiries: number; saves: number; offers: number;
  conversion: number | null; categoryMedianViews: number | null; tips: Tip[];
};
type Data = {
  days: number;
  totals: { liveAds: number; views: number; enquiries: number; saves: number; offers: number; needsAttention: number; inRange: { views?: number; enquiries: number; saves: number; offers: number } };
  series: { day: string; views: number; enquiries: number; saves: number; offers: number }[];
  ads: Ad[];
};

const RANGES = [7, 30, 90] as const;
const nf = new Intl.NumberFormat('en-US');
const ACTION_LABEL: Record<NonNullable<Tip['action']>, string> = { edit: 'Edit ad', bump: 'Go to dashboard', republish: 'Go to dashboard' };

function Tile({ icon: Icon, label, value, hint, tone }: { icon: typeof Eye; label: string; value: string; hint: string; tone: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br ${tone} text-white`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className="text-2xl font-bold tabular-nums text-gray-900">{value}</p>
      <p className="text-xs text-gray-500">{hint}</p>
    </div>
  );
}

// How this ad's views compare with a typical live ad in its category.
function versusTypical(ad: Ad): { text: string; tone: string } | null {
  if (!ad.categoryMedianViews) return null;
  const ratio = ad.views / ad.categoryMedianViews;
  if (ratio >= 1.25) return { text: `${Math.round(ratio * 10) / 10}× typical views`, tone: 'bg-emerald-50 text-emerald-700' };
  if (ratio <= 0.5) return { text: 'Below typical views', tone: 'bg-amber-50 text-amber-700' };
  return { text: 'Typical views', tone: 'bg-gray-100 text-gray-600' };
}

export default function SellerPerformancePage() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      setSignedIn(false); // eslint-disable-line react-hooks/set-state-in-effect -- read once from storage
      return;
    }
    let cancelled = false;
    apiCall(`/users/me/performance?days=${days}`)
      .then((r) => !cancelled && setData(r.data))
      .catch(() => !cancelled && setError('Could not load your numbers. Try again.'));
    return () => {
      cancelled = true;
    };
  }, [days]);

  if (!signedIn) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Header />
        <section className="mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Sign in to see how your ads are doing</h1>
          <Link href="/auth?next=/seller/performance" className="mt-6 inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white">Sign in</Link>
        </section>
        <Footer />
      </main>
    );
  }

  const t = data?.totals;
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="mx-auto max-w-6xl px-4 py-8">
        <Link href="/seller/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600"><ArrowLeft className="h-4 w-4" /> Seller dashboard</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold text-gray-900"><BarChart3 className="h-7 w-7 text-indigo-600" aria-hidden="true" /> Ad performance</h1>
            <p className="mt-1 text-gray-600">Views, messages, saves and offers for each of your ads, with tips to sell faster.</p>
          </div>
          <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-gray-200" role="group" aria-label="Period">
            {RANGES.map((r) => (
              <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${days === r ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                {r} days
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mt-6 text-red-600">{error}</p>}
        {!data && !error && <p className="mt-6 text-gray-600">Loading…</p>}

        {data && t && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile icon={Eye} label="Views" value={nf.format(t.views)} hint={`all time · ${nf.format(t.inRange.views ?? 0)} in the last ${data.days} days`} tone="from-blue-500 to-indigo-500" />
              <Tile icon={MessageCircle} label="New chats" value={nf.format(t.inRange.enquiries)} hint={`last ${data.days} days · ${nf.format(t.enquiries)} buyers in total`} tone="from-pink-500 to-rose-500" />
              <Tile icon={Heart} label="Saves" value={nf.format(t.inRange.saves)} hint={`last ${data.days} days · ${nf.format(t.saves)} in total`} tone="from-amber-500 to-orange-500" />
              <Tile icon={Tag} label="Offers" value={nf.format(t.inRange.offers)} hint={`last ${data.days} days · ${nf.format(t.offers)} in total`} tone="from-emerald-500 to-teal-500" />
            </div>

            <div className="mt-6 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100">
              <h2 className="font-bold text-gray-900">Buyer interest, day by day</h2>
              <div className="mt-3 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.series} margin={{ left: -24, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={false} minTickGap={16} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }} />
                    <Area isAnimationActive={false} type="monotone" dataKey="views" name="Views" stroke="#6366f1" fill="#e0e7ff" fillOpacity={0.6} strokeWidth={2} />
                    <Area isAnimationActive={false} type="monotone" dataKey="enquiries" name="New chats" stroke="#e11d48" fill="#fecdd3" strokeWidth={2} />
                    <Area isAnimationActive={false} type="monotone" dataKey="saves" name="Saves" stroke="#f59e0b" fill="#fde68a" fillOpacity={0.5} strokeWidth={2} />
                    <Area isAnimationActive={false} type="monotone" dataKey="offers" name="Offers" stroke="#10b981" fill="#a7f3d0" fillOpacity={0.5} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <h2 className="mt-8 text-xl font-bold text-gray-900">
              Your ads {t.needsAttention > 0 && <span className="ml-2 rounded-full bg-amber-100 px-2.5 py-0.5 align-middle text-sm font-semibold text-amber-800">{t.needsAttention} need attention</span>}
            </h2>
            {!data.ads.length && <p className="mt-3 text-gray-600">No published ads yet. <Link href="/sell/new" className="font-semibold text-blue-600">Post your first ad</Link>.</p>}
            <ul className="mt-3 grid gap-3 lg:grid-cols-2">
              {data.ads.map((ad) => {
                const vs = versusTypical(ad);
                return (
                  <li key={ad.id} className="min-w-0 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/listings/${ad.id}`} className="min-w-0 font-semibold text-gray-900 hover:underline"><span className="line-clamp-2">{ad.title}</span></Link>
                      <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-600">{ad.status}</span>
                    </div>
                    <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
                      {[
                        ['Views', ad.views],
                        ['Chats', ad.enquiries],
                        ['Saves', ad.saves],
                        ['Offers', ad.offers],
                      ].map(([k, v]) => (
                        <div key={k} className="rounded-xl bg-gray-50 py-2">
                          <dt className="text-[11px] font-medium text-gray-500">{k}</dt>
                          <dd className="text-lg font-bold tabular-nums text-gray-900">{nf.format(Number(v))}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <span>{ad.viewsPerDay} view{ad.viewsPerDay === 1 ? "" : "s"} a day</span>
                      {ad.conversion !== null && <span>· {ad.conversion} chats per 100 views</span>}
                      {vs && <span className={`rounded-full px-2 py-0.5 font-semibold ${vs.tone}`}>{vs.text}</span>}
                    </p>
                    {ad.tips.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {ad.tips.map((tip) => (
                          <li key={tip.text} className={`flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${tip.tone === 'warn' ? 'bg-amber-50 text-amber-900' : 'bg-indigo-50 text-indigo-900'}`}>
                            {tip.tone === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
                            <span className="min-w-0 flex-1">{tip.text}</span>
                            {tip.action && (
                              <Link href={tip.action === 'edit' ? `/listings/${ad.id}/edit` : '/seller/dashboard'} className="shrink-0 font-semibold underline">
                                {ACTION_LABEL[tip.action]}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
      <Footer />
    </main>
  );
}
