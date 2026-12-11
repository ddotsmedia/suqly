'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, HandCoins, Inbox, Loader2, MessageCircle, Send } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { formatAed } from '@/lib/offers';
import { timeAgo } from '@/lib/site';
import HeroBackdrop from '@/components/HeroBackdrop';

interface Offer {
  id: number;
  direction: 'sent' | 'received';
  amount: number;
  askingPrice: number | null;
  createdAt: string;
  offersInThread: number;
  listing: { id: number; title: string; currency: string; status: string; image: string | null } | null;
  otherUser: { id: number; displayName: string };
}

type Tab = 'received' | 'sent';

function percentBelow(amount: number, asking: number | null): number | null {
  if (!asking || asking <= 0 || amount >= asking) return null;
  return Math.round(((asking - amount) / asking) * 100);
}

export default function OffersPage() {
  const [signedIn, setSignedIn] = useState(true);
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('received');

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      setSignedIn(false);
      return;
    }
    apiCall('/messages/offers')
      .then((res) => {
        const list: Offer[] = Array.isArray(res.data) ? res.data : [];
        setOffers(list);
        if (!list.some((o) => o.direction === 'received') && list.some((o) => o.direction === 'sent')) setTab('sent');
      })
      .catch(() => {
        setOffers([]);
        setError('Could not load your offers. Refresh to try again.');
      });
  }, []);

  const counts = useMemo(
    () => ({
      received: offers?.filter((o) => o.direction === 'received').length ?? 0,
      sent: offers?.filter((o) => o.direction === 'sent').length ?? 0,
    }),
    [offers],
  );
  const shown = offers?.filter((o) => o.direction === tab) ?? [];

  if (!signedIn) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Header />
        <section className="max-w-xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Sign in to see your offers</h1>
          <Link href="/auth?next=/offers" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md">
            Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-amber-500 via-orange-500 to-rose-500 text-white">
        <HeroBackdrop />
        <div className="max-w-5xl mx-auto px-4 py-10 flex items-center gap-4">
          <span className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
            <HandCoins className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-3xl font-bold">My offers</h1>
            <p className="mt-1 text-orange-50">Offers buyers made on your ads, and offers you made to sellers.</p>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-8">
        <div className="inline-flex rounded-xl bg-white p-1 shadow-xs ring-1 ring-gray-100" role="tablist" aria-label="Offer direction">
          {([['received', 'Received', Inbox], ['sent', 'Sent', Send]] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === key ? 'bg-orange-500 text-white shadow' : 'text-gray-600 hover:text-gray-900'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {label} <span className={tab === key ? 'text-orange-100' : 'text-gray-400'}>{counts[key]}</span>
            </button>
          ))}
        </div>

        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {offers === null ? (
          <div className="flex justify-center py-16 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
        ) : shown.length === 0 ? (
          <div className="mt-6 rounded-3xl bg-white p-10 text-center shadow-xs ring-1 ring-gray-100">
            <HandCoins className="mx-auto h-10 w-10 text-orange-400" aria-hidden="true" />
            <p className="mt-3 font-semibold text-gray-900">{tab === 'received' ? 'No offers on your ads yet' : "You haven't made any offers yet"}</p>
            <p className="mt-1 text-sm text-gray-500">
              {tab === 'received' ? 'When a buyer makes an offer, it shows up here.' : 'Use "Make an offer" on any ad to send the seller a price.'}
            </p>
            {tab === 'sent' && (
              <Link href="/listings" className="mt-5 inline-flex items-center gap-1 rounded-xl bg-orange-500 px-5 py-2.5 font-semibold text-white">
                Browse ads <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        ) : (
          <ul className="mt-6 grid gap-4">
            {shown.map((o) => {
              const below = percentBelow(o.amount, o.askingPrice);
              const chat = `/messages/${o.otherUser.id}${o.listing ? `?listing=${o.listing.id}` : ''}`;
              return (
                <li key={o.id} className="flex flex-col sm:flex-row gap-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-100">
                  <Link href={o.listing ? `/listings/${o.listing.id}` : '#'} aria-label={o.listing ? `Open the ad: ${o.listing.title ?? ''}`.trim() : 'Ad no longer available'} className="relative h-28 w-full sm:w-36 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                    {o.listing?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={o.listing.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-xs text-gray-400">No photo</span>
                    )}
                    {o.listing?.status === 'sold' && <span className="absolute left-2 top-2 rounded-full bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white">Sold</span>}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-gray-900">{o.listing?.title ?? 'Listing no longer available'}</p>
                    <p className="mt-1 text-sm text-gray-500">
                      {o.direction === 'received' ? `From ${o.otherUser.displayName}` : `To ${o.otherUser.displayName}`} · {timeAgo(o.createdAt)}
                      {o.offersInThread > 1 && ` · ${o.offersInThread} offers in this chat`}
                    </p>
                    <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="rounded-lg bg-linear-to-r from-amber-400 to-orange-400 px-3 py-1 text-lg font-bold text-gray-900">AED {formatAed(o.amount)}</span>
                      {o.askingPrice !== null && (
                        <span className="text-sm text-gray-500">
                          Asking AED {formatAed(o.askingPrice)}{below !== null && <span className="ml-1 font-semibold text-orange-600">({below}% below)</span>}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex sm:flex-col justify-end gap-2">
                    <Link href={chat} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" /> {o.direction === 'received' ? 'Reply' : 'Open chat'}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <Footer />
    </main>
  );
}
