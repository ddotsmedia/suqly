import type { Metadata } from 'next';
import Link from 'next/link';
import { BedDouble } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import { ListingCard } from '@/components/ListingCards';
import { absoluteUrl, API_URL, EMIRATES, ListingSummary, readListingsBody } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { FOOD_PREFERENCES, PROPERTY_TYPES, SHARED_PROPERTY_TYPES, TENANT_TYPES } from '@/lib/verticals';

export const metadata: Metadata = {
  title: 'Bed space and rooms for rent in the UAE',
  description: 'Bed spaces, partitions and private rooms in Dubai, Abu Dhabi, Sharjah and more. Filter by rent, metro, who can move in and kitchen.',
  keywords: keywordsFor('bed space Dubai', 'room for rent Dubai', 'partition for rent Dubai', 'bed space Abu Dhabi', 'room for rent Sharjah', 'bachelor room UAE'),
  alternates: { canonical: absoluteUrl('/property/rooms') },
};

const KEYS = ['emirate', 'propertyType', 'tenant', 'food', 'metro', 'priceMax', 'billsIncluded', 'page'] as const;
type SP = Partial<Record<(typeof KEYS)[number], string>>;
const field = 'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm';

function query(sp: SP) {
  const q = new URLSearchParams({ category: 'property', purpose: 'rent', shared: 'true', limit: '24' });
  for (const k of KEYS) if (typeof sp[k] === 'string' && sp[k]) q.set(k, sp[k]!);
  return q;
}

async function load(sp: SP): Promise<{ items: ListingSummary[]; pages: number; total: number } | null> {
  try {
    const res = await fetch(`${API_URL}/listings?${query(sp)}`, { next: { revalidate: 120 } });
    return res.ok ? readListingsBody(await res.json()) : null;
  } catch {
    return null;
  }
}

function Select({ name, label, value, options }: { name: string; label: string; value?: string; options: [string, string][] }) {
  return (
    <label className="text-sm font-semibold text-gray-700">{label}
      <select name={name} defaultValue={value ?? ''} className={field}>
        <option value="">Any</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export default async function RoomsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const result = await load(sp);
  const page = Math.max(Number(sp.page) || 1, 1);
  const pageHref = (n: number) => {
    const q = new URLSearchParams();
    for (const k of KEYS) if (k !== 'page' && sp[k]) q.set(k, sp[k]!);
    q.set('page', String(n));
    return `/property/rooms?${q}`;
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="Bed space and rooms" subtitle="Bed spaces, partitions and private rooms. Rent is usually per month." icon={BedDouble} gradient="from-emerald-700 to-teal-600" crumbs={[{ name: 'Home', href: '/' }, { name: 'Property', href: '/property' }, { name: 'Rooms' }]} />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <form action="/property/rooms" className="grid gap-3 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-gray-200 sm:grid-cols-3 lg:grid-cols-4">
          <Select name="emirate" label="Emirate" value={sp.emirate} options={EMIRATES.map((e) => [e.slug, e.name])} />
          <Select name="propertyType" label="Type" value={sp.propertyType} options={SHARED_PROPERTY_TYPES.map((t) => [t, PROPERTY_TYPES[t as keyof typeof PROPERTY_TYPES]])} />
          <Select name="tenant" label="For" value={sp.tenant} options={Object.entries(TENANT_TYPES).filter(([k]) => k !== 'any')} />
          <Select name="food" label="Kitchen" value={sp.food} options={Object.entries(FOOD_PREFERENCES).filter(([k]) => k !== 'any')} />
          <label className="text-sm font-semibold text-gray-700">Metro or area<input name="metro" defaultValue={sp.metro ?? ''} maxLength={60} className={field} /></label>
          <label className="text-sm font-semibold text-gray-700">Max rent (AED)<input name="priceMax" type="number" min={0} defaultValue={sp.priceMax ?? ''} className={field} /></label>
          <label className="flex items-center gap-2 self-end py-2 text-sm font-semibold text-gray-700"><input type="checkbox" name="billsIncluded" value="true" defaultChecked={sp.billsIncluded === 'true'} /> Bills included</label>
          <button type="submit" className="self-end rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500">Search</button>
        </form>
        <p className="mt-4 text-sm text-gray-600">
          See the room before paying any deposit. Sharing or partitioning needs the landlord&apos;s permission and must follow the emirate&apos;s rules.{' '}
          <Link href="/sell/new?category=property" className="font-semibold text-emerald-700 hover:underline">Post your room</Link>
        </p>

        {result === null ? (
          <p className="mt-10 text-center text-gray-600">Could not load the ads. Please refresh.</p>
        ) : !result.items.length ? (
          <p className="mt-10 text-center text-gray-600">No rooms match yet. Try fewer filters.</p>
        ) : (
          <>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {result.items.map((l) => <li key={l.id} className="flex"><ListingCard listing={l} /></li>)}
            </ul>
            <div className="mt-8 flex justify-center gap-3 text-sm font-semibold">
              {page > 1 && <Link href={pageHref(page - 1)} className="rounded-xl bg-white px-4 py-2 ring-1 ring-gray-200">Previous</Link>}
              {page < result.pages && <Link href={pageHref(page + 1)} className="rounded-xl bg-white px-4 py-2 ring-1 ring-gray-200">Next</Link>}
            </div>
          </>
        )}
      </div>
      <Footer />
    </main>
  );
}
