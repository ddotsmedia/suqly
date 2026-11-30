'use client';

import { ListingCard } from '@/components/ListingCards';
import type { ListingSummary } from '@/lib/site';
import { useEffect, useState } from 'react';

type Similar = {
  id: number;
  title: string;
  price: number | string;
  emirate?: string;
  images?: { imageUrl: string }[];
};

export default function SimilarListings({
  listingId,
  category,
  emirate,
}: {
  listingId: number;
  category?: string;
  emirate?: string;
}) {
  const [items, setItems] = useState<Similar[]>([]);

  useEffect(() => {
    if (!category) return;
    let cancelled = false;
    const params = new URLSearchParams({ category, limit: '8' });
    if (emirate) params.set('emirate', emirate);
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/listings?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (cancelled || !body?.data) return;
        const others = (body.data as Similar[]).filter((l) => l.id !== listingId).slice(0, 4);
        setItems(others);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [listingId, category, emirate]);

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="similar-heading" className="mt-10">
      <h2 id="similar-heading" className="text-xl font-bold mb-4">Similar listings</h2>
      <ul className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {items.map((item) => (
          <li key={item.id} className="flex">
            <ListingCard listing={item as unknown as ListingSummary} />
          </li>
        ))}
      </ul>
    </section>
  );
}
