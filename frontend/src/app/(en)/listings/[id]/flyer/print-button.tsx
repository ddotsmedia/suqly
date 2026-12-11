'use client';

import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';

export default function PrintButton({ listingId }: { listingId: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Link href={`/listings/${listingId}`} className="inline-flex items-center gap-1.5 font-semibold text-gray-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the ad
      </Link>
      <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">
        <Printer className="h-4 w-4" aria-hidden="true" /> Print flyer
      </button>
    </div>
  );
}
