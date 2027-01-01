import type { Metadata } from 'next';
import Link from 'next/link';
import { PlaneTakeoff } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import { absoluteUrl, API_URL } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { walkInDay } from '@/lib/verticals';

export const metadata: Metadata = {
  title: 'Leaving UAE sales: furniture, cars and home items',
  description: 'People moving out of the UAE selling furniture, appliances, cars and more. Each seller’s items on one page, with their leaving date.',
  keywords: keywordsFor('leaving UAE sale', 'moving out sale Dubai', 'leaving Dubai furniture sale', 'expat sale Abu Dhabi'),
  alternates: { canonical: absoluteUrl('/leaving') },
};

type Sale = { userId: number; leavingDate: string; takeAllPrice: number | null; seller: { name: string }; count: number; cover: { thumbnailUrl?: string; fullUrl?: string; imageUrl?: string } | null };

async function load(): Promise<Sale[] | null> {
  try {
    const res = await fetch(`${API_URL}/moving-sales`, { next: { revalidate: 120 } });
    return res.ok ? (await res.json())?.data ?? [] : null;
  } catch {
    return null;
  }
}

export default async function LeavingPage() {
  const sales = await load();
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="Leaving UAE sales" subtitle="One seller, one page: everything they need to sell before they fly." icon={PlaneTakeoff} gradient="from-orange-600 to-rose-600" crumbs={[{ name: 'Home', href: '/' }, { name: 'Leaving UAE' }]} />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <p className="text-sm text-gray-700">Moving out? <Link href="/account/leaving-sale" className="font-semibold text-orange-700 hover:underline">Create your sale page</Link> and share one link.</p>
        {sales === null ? (
          <p className="mt-10 text-center text-gray-600">Could not load the sales. Please refresh.</p>
        ) : !sales.length ? (
          <p className="mt-10 text-center text-gray-600">No sales right now.</p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sales.map((s) => {
              const img = s.cover?.thumbnailUrl || s.cover?.fullUrl || s.cover?.imageUrl;
              return (
                <li key={s.userId}>
                  <Link href={`/leaving/${s.userId}`} className="block overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-gray-200 hover:ring-orange-300">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {img ? <img src={img} alt="" className="aspect-4/3 w-full object-cover" /> : <div className="aspect-4/3 bg-orange-50" />}
                    <div className="p-4">
                      <p className="font-bold text-gray-900">{s.seller.name}</p>
                      <p className="text-sm text-gray-600">{s.count} item{s.count === 1 ? '' : 's'} · leaving {walkInDay(s.leavingDate)}</p>
                      {s.takeAllPrice && <p className="mt-1 text-sm font-semibold text-orange-700">Take all: AED {s.takeAllPrice.toLocaleString('en-US')}</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <Footer />
    </main>
  );
}
