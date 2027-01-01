import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { PlaneTakeoff } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import ShareLink from '@/components/ShareLink';
import { ListingCard } from '@/components/ListingCards';
import { absoluteUrl, API_URL, ListingSummary } from '@/lib/site';
import { walkInDay } from '@/lib/verticals';

type Data = { sale: { leavingDate: string; note: string | null; takeAllPrice: number | null }; seller: { id: number; name: string }; items: ListingSummary[] };

async function load(id: string): Promise<Data | null> {
  if (!/^\d{1,9}$/.test(id)) return null;
  const res = await fetch(`${API_URL}/moving-sales/${id}`, { next: { revalidate: 60 } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Could not load this sale');
  return (await res.json()).data;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const data = await load(id).catch(() => null);
  if (!data) return { title: 'Sale ended', robots: { index: false } };
  const title = `${data.seller.name} is leaving the UAE: ${data.items.length} items for sale`;
  return { title, description: `Everything must go before ${walkInDay(data.sale.leavingDate)}.`, alternates: { canonical: absoluteUrl(`/leaving/${id}`) } };
}

export default async function SalePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { sale, seller, items } = data;
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title={`${seller.name}'s leaving sale`} subtitle={`Leaving on ${walkInDay(sale.leavingDate)}`} icon={PlaneTakeoff} gradient="from-orange-600 to-rose-600" crumbs={[{ name: 'Home', href: '/' }, { name: 'Leaving UAE', href: '/leaving' }, { name: seller.name }]} />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-200">
          <div>
            {sale.note && <p className="whitespace-pre-line text-gray-800">{sale.note}</p>}
            {sale.takeAllPrice && <p className="mt-1 text-lg font-bold text-orange-700">Take everything for AED {sale.takeAllPrice.toLocaleString('en-US')}</p>}
            <p className="text-sm text-gray-600">Open any item to chat with the seller. See items before you pay.</p>
          </div>
          <ShareLink url={absoluteUrl(`/leaving/${id}`)} title={`${seller.name}'s leaving sale`} className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-500" />
        </div>
        {!items.length ? (
          <p className="mt-10 text-center text-gray-600">Everything has been sold. <Link href="/leaving" className="font-semibold text-orange-700 hover:underline">See other sales</Link></p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((l) => <li key={l.id} className="flex"><ListingCard listing={l} /></li>)}
          </ul>
        )}
      </div>
      <Footer />
    </main>
  );
}
