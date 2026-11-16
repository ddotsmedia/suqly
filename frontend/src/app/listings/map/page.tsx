import type { Metadata } from 'next';
import { Suspense } from 'react';
import Header from '@/components/Header';
import MapBrowser from '@/components/MapBrowser';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Map search — listings near you in the UAE',
  description: 'See ads for sale and rent on a map of Dubai, Abu Dhabi, Sharjah and the rest of the UAE.',
  alternates: { canonical: absoluteUrl('/listings/map') },
};

export default function MapPage() {
  return (
    <main className="flex h-dvh flex-col bg-gray-50">
      <Header />
      <Suspense>
        <MapBrowser />
      </Suspense>
    </main>
  );
}
