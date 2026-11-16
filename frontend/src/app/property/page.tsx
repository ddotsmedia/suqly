import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Building2, House, KeyRound } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import { EmirateTiles } from '@/components/BrowseLinks';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { absoluteUrl, EMIRATES } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Property for rent and sale in the UAE',
  description: 'Apartments, villas and townhouses for rent and for sale in Dubai, Abu Dhabi, Sharjah and across the UAE. Filter by bedrooms, type and price.',
  keywords: keywordsFor('property UAE', 'apartments for rent Dubai', 'villas for sale Abu Dhabi', 'flats for rent Sharjah'),
  alternates: { canonical: absoluteUrl('/property') },
};

const CHOICES = [
  { href: '/property/rent', title: 'For rent', text: 'Apartments, villas and rooms to rent, with yearly rent shown up front.', icon: KeyRound, tone: 'from-emerald-500 to-teal-600' },
  { href: '/property/sale', title: 'For sale', text: 'Homes, land and commercial units to buy across all seven emirates.', icon: House, tone: 'from-indigo-500 to-purple-600' },
];

export default function PropertyHub() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Property' }]}
        title="Property in the UAE"
        subtitle="Rent or buy apartments, villas and townhouses directly from owners and agents."
        icon={Building2}
        gradient="from-emerald-500 to-teal-600"
        scope={{ category: 'property' }}
        searchLabel="Search property, e.g. 2 bed Marina"
      />
      <section className="max-w-6xl mx-auto px-4 py-10 grid gap-5 sm:grid-cols-2">
        {CHOICES.map((c) => (
          <Link key={c.href} href={c.href} className={`group relative overflow-hidden rounded-3xl bg-linear-to-br ${c.tone} p-8 text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl`}>
            <c.icon className="absolute -right-6 -bottom-6 h-40 w-40 text-white/15" aria-hidden="true" />
            <h2 className="text-3xl font-bold">{c.title}</h2>
            <p className="mt-2 max-w-sm text-white/90">{c.text}</p>
            <span className="mt-6 inline-flex items-center gap-1 font-semibold">Browse <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
          </Link>
        ))}
        <p className="sm:col-span-2 text-sm text-gray-600">
          What should you pay? <Link href="/price-guide/property" className="font-semibold text-emerald-700 hover:underline">See typical rents and sale prices by area</Link>
        </p>
      </section>
      <EmirateTiles title="Property to rent by emirate" emirates={EMIRATES} hrefFor={(e) => `/property/rent?emirate=${e}`} />
      <Footer />
    </main>
  );
}
