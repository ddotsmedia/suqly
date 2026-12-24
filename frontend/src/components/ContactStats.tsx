'use client';

import { useEffect, useState } from 'react';
import { getContactStats } from '@/lib/api';

// Owner view: how many buyers tapped Call / WhatsApp on this ad.
export default function ContactStats({ listingId }: { listingId: number }) {
  const [s, setS] = useState<{ call: number; whatsapp: number } | null>(null);
  useEffect(() => {
    getContactStats(listingId).then(setS).catch(() => setS(null));
  }, [listingId]);
  if (!s) return null;
  return (
    <p className="rounded-xl bg-green-50 px-4 py-2.5 text-sm text-green-800">
      Call taps: <b>{s.call}</b> · WhatsApp taps: <b>{s.whatsapp}</b>
    </p>
  );
}
