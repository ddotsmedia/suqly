'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, History, Trash2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { clearRecent, readRecent, RecentListing } from '@/lib/recent';
import HeroBackdrop from '@/components/HeroBackdrop';

export default function RecentlyViewedPage() {
  const [items, setItems] = useState<RecentListing[] | null>(null);

  useEffect(() => {
    setItems(readRecent());
  }, []);

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-sky-600 via-blue-700 to-indigo-700 text-white">
        <HeroBackdrop />
        <div className="max-w-7xl mx-auto px-4 py-10 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="hidden sm:flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
              <History className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-3xl font-bold">Recently viewed</h1>
              <p className="mt-1 text-blue-100">Ads you opened on this device, newest first. Only you can see this list.</p>
            </div>
          </div>
          {items && items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearRecent();
                setItems([]);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear history
            </button>
          )}
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 py-8">
        {items === null ? null : items.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center shadow-xs ring-1 ring-gray-100">
            <History className="mx-auto h-10 w-10 text-blue-400" aria-hidden="true" />
            <p className="mt-3 font-semibold text-gray-900">Nothing here yet</p>
            <p className="mt-1 text-sm text-gray-500">Ads you open will appear here so you can find them again.</p>
            <Link href="/listings" className="mt-5 inline-flex items-center gap-1 rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white">
              Browse ads <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <ListingCards listings={items} />
        )}
      </section>
      <Footer />
    </main>
  );
}
