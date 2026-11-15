'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import ListingCards from '@/components/ListingCards';
import { API_URL, ListingSummary, readListingsBody } from '@/lib/site';

// Newest listings as photo cards, so visitors see real items straight away.
export default function HomeFreshListings() {
  const [items, setItems] = useState<ListingSummary[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/listings?page=1&limit=8&sort=newest`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled) setItems(json ? readListingsBody(json).items : []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (items !== null && items.length === 0) return null;

  return (
    <section className="bg-gradient-to-b from-gray-50 to-white" aria-labelledby="fresh-heading">
      <div className="max-w-7xl mx-auto px-4 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Just posted
            </p>
            <h2 id="fresh-heading" className="mt-2 text-3xl font-bold text-gray-900">Fresh listings</h2>
          </div>
          <Link href="/listings" className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800">
            View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {items === null ? (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="rounded-xl border border-gray-200 bg-white overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-gray-200" />
                <div className="p-4 space-y-2">
                  <div className="h-5 w-1/2 bg-gray-200 rounded" />
                  <div className="h-4 w-3/4 bg-gray-100 rounded" />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ListingCards listings={items} />
        )}
      </div>
    </section>
  );
}
