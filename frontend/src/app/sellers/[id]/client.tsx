'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { apiCall } from '@/lib/api';
import { BadgeCheck, CalendarDays, Clock, MessageSquareText, Star, Store, Tag, type LucideIcon } from 'lucide-react';
import type { ListingSummary } from '@/lib/site';

interface SellerProfile {
  displayName?: string;
  sellerBio?: string;
  avatarUrl?: string;
  sellerScore?: number;
  responseRate?: number;
  avgResponseTime?: number;
  premiumTier?: string;
  profileVerified?: boolean;
  listingsCount?: number;
  joinedAt?: string;
}

interface Review {
  id: number;
  rating: number;
  comment?: string;
  createdAt: string;
}

export default function SellerProfileContent({ id }: { id: string }) {
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'notfound'>('loading');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    apiCall(`/sellers/${id}`)
      .then(async (res) => {
        if (cancelled) return;
        setSeller(res.data ?? null);
        setStatus('ready');

        // Listings and reviews are optional: a failure should not hide the profile.
        const [l, r] = await Promise.allSettled([
          apiCall(`/sellers/${id}/listings?limit=12`),
          apiCall(`/reviews/sellers/${id}`),
        ]);
        if (cancelled) return;
        if (l.status === 'fulfilled') setListings(l.value.data ?? []);
        if (r.status === 'fulfilled') {
          setReviews(r.value.data ?? []);
          setAvgRating(r.value.avgRating ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('notfound');
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (status === 'loading') {
    return (
      <main className="min-h-screen bg-gray-50">
        <Header />
        <p className="max-w-6xl mx-auto px-4 py-10 text-gray-600">Loading…</p>
        <Footer />
      </main>
    );
  }

  if (status === 'notfound' || !seller) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Header />
        <p className="max-w-6xl mx-auto px-4 py-10 text-gray-700">This seller could not be found.</p>
        <Footer />
      </main>
    );
  }

  const name = seller.displayName || 'Seller';
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const memberSince = seller.joinedAt
    ? new Date(seller.joinedAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : null;

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />

      <section className="relative h-44 md:h-56 overflow-hidden bg-linear-to-br from-blue-700 via-indigo-700 to-purple-700">
        <Store className="pointer-events-none absolute -right-8 -top-8 h-64 w-64 text-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
      </section>

      <section className="relative z-10 max-w-6xl mx-auto px-4 -mt-20">
        <div className="rounded-3xl bg-white p-6 md:p-8 shadow-xl ring-1 ring-gray-100">
          <div className="flex flex-col md:flex-row md:items-end gap-5">
            {seller.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={seller.avatarUrl} alt={name} className="-mt-20 h-28 w-28 rounded-3xl object-cover shadow-lg ring-4 ring-white" />
            ) : (
              <div className="-mt-20 flex h-28 w-28 items-center justify-center rounded-3xl bg-linear-to-br from-amber-400 to-orange-500 text-3xl font-bold text-white shadow-lg ring-4 ring-white">
                {initials}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-900">{name}</h1>
                {seller.profileVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified
                  </span>
                )}
                {seller.premiumTier && (
                  <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold uppercase text-indigo-800">
                    {seller.premiumTier}
                  </span>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
                {memberSince && (
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" aria-hidden="true" /> Member since {memberSince}</span>
                )}
                {avgRating != null && reviews.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Stars value={avgRating} /> {avgRating.toFixed(1)} ({reviews.length})
                  </span>
                )}
              </p>
            </div>
          </div>
          {seller.sellerBio && <p className="mt-5 max-w-3xl text-gray-700 whitespace-pre-line">{seller.sellerBio}</p>}

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat icon={Tag} tone="from-emerald-500 to-teal-500" label="Active listings" value={seller.listingsCount ?? listings.length} />
            <Stat icon={MessageSquareText} tone="from-blue-500 to-indigo-500" label="Reviews" value={reviews.length} />
            <Stat icon={Star} tone="from-amber-500 to-orange-500" label="Average rating" value={avgRating != null && reviews.length > 0 ? `${avgRating.toFixed(1)} / 5` : 'No reviews yet'} />
            <Stat
              icon={Clock}
              tone="from-pink-500 to-rose-500"
              label="Response rate"
              value={seller.responseRate != null ? `${seller.responseRate}%` : 'Not yet available'}
            />
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-gray-900">Listings from {name}</h2>
          <Link href={`/stores/${id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:underline">
            <Store className="h-4 w-4" aria-hidden="true" /> Visit store
          </Link>
        </div>
        <ListingCards listings={listings} emptyText="This seller has no live listings right now." />

        <div className="mt-12 mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-gray-900">Reviews</h2>
          {reviews.length > 0 && (
            <Link href={`/sellers/${id}/reviews`} className="text-sm font-semibold text-blue-700 hover:underline">
              See all reviews →
            </Link>
          )}
        </div>
        {reviews.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-gray-600 ring-1 ring-gray-100">No reviews yet.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100">
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="inline-flex items-center gap-2 font-semibold text-gray-900">
                    <Stars value={r.rating} /> {r.rating} / 5
                  </span>
                  <span className="text-gray-500">{new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                {r.comment && <p className="mt-3 text-gray-700">{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <Footer />
    </main>
  );
}

function Stars({ value }: { value: number }) {
  const full = Math.round(Math.max(0, Math.min(5, value)));
  return (
    <span className="inline-flex" aria-label={`${value.toFixed(1)} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`h-4 w-4 ${i <= full ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} aria-hidden="true" />
      ))}
    </span>
  );
}

function Stat({ icon: Icon, tone, label, value }: { icon: LucideIcon; tone: string; label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-gray-50 p-4 ring-1 ring-gray-100">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br ${tone} text-white`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm text-gray-600">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
