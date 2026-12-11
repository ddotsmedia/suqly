import type { Metadata } from 'next';
import Link from 'next/link';
import { Building2, ChevronRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { FilterChips, PriceGuideNote, PriceSummary, PriceTable } from '@/components/PriceGuideView';
import { absoluteUrl, EMIRATES, findEmirate } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { fetchPriceGuide } from '@/lib/price-guide';
import { BEDROOM_OPTIONS, PROPERTY_TYPES } from '@/lib/verticals';
import HeroBackdrop from '@/components/HeroBackdrop';

type SP = Promise<{ purpose?: string; emirate?: string; bedrooms?: string; propertyType?: string }>;
type Filters = { purpose: 'rent' | 'sale'; emirate?: string; bedrooms?: string; propertyType?: string };

function readFilters(sp: Awaited<SP>): Filters {
  return {
    purpose: sp.purpose === 'sale' ? 'sale' : 'rent',
    emirate: sp.emirate && findEmirate(sp.emirate) ? sp.emirate : undefined,
    bedrooms: BEDROOM_OPTIONS.some((b) => b.value === sp.bedrooms) ? sp.bedrooms : undefined,
    propertyType: sp.propertyType && sp.propertyType in PROPERTY_TYPES ? sp.propertyType : undefined,
  };
}

function href(f: Partial<Filters>, base = '/price-guide/property') {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) q.set(k, v);
  return q.size ? `${base}?${q}` : base;
}

function describe(f: Filters) {
  const beds = f.bedrooms === undefined ? '' : f.bedrooms === '0' ? 'Studio ' : `${f.bedrooms === '5' ? '5+' : f.bedrooms}-bed `;
  const type = f.propertyType ? PROPERTY_TYPES[f.propertyType as keyof typeof PROPERTY_TYPES].toLowerCase() : 'property';
  const where = f.emirate ? findEmirate(f.emirate)!.name : 'the UAE';
  return { what: `${beds}${type}`.replace(/^\w/, (c) => c.toUpperCase()), where, verb: f.purpose === 'rent' ? 'rents' : 'sale prices' };
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const f = readFilters(await searchParams);
  const d = describe(f);
  return {
    title: `${d.what} ${d.verb} in ${d.where}`,
    description: `Typical ${f.purpose === 'rent' ? 'yearly rent' : 'asking price'} for ${d.what.toLowerCase()} in ${d.where}, with a breakdown by area and bedrooms, from real Suqly ads.`,
    keywords: keywordsFor('rent prices Dubai', 'property prices UAE', 'average rent UAE'),
    alternates: { canonical: absoluteUrl(href({ purpose: f.purpose, emirate: f.emirate })) },
  };
}

export default async function PropertyPriceGuide({ searchParams }: { searchParams: SP }) {
  const f = readFilters(await searchParams);
  const guide = await fetchPriceGuide('property', f);
  const d = describe(f);
  const listingsHref = href({ emirate: f.emirate, bedrooms: f.bedrooms, propertyType: f.propertyType }, `/property/${f.purpose}`);

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-emerald-600 to-teal-700 text-white">
        <HeroBackdrop />
        <div className="max-w-5xl mx-auto px-4 py-10">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-white/80">
              <li><Link href="/" className="hover:underline">Home</Link></li>
              <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><Link href="/price-guide" className="hover:underline">Price guide</Link></li>
              <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><span>Property</span></li>
            </ol>
          </nav>
          <h1 className="mt-4 flex items-center gap-3 text-3xl font-extrabold md:text-4xl">
            <Building2 className="h-8 w-8" aria-hidden="true" /> {d.what} {d.verb} in {d.where}
          </h1>
          <div className="mt-6 inline-flex rounded-xl bg-white/15 p-1" role="group" aria-label="Rent or buy">
            {(['rent', 'sale'] as const).map((p) => (
              <Link key={p} href={href({ ...f, purpose: p })} aria-current={f.purpose === p ? 'page' : undefined}
                className={`rounded-lg px-5 py-2 text-sm font-semibold ${f.purpose === p ? 'bg-white text-emerald-800' : 'text-white hover:bg-white/10'}`}>
                {p === 'rent' ? 'Rent' : 'Buy'}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <div className="max-w-5xl mx-auto space-y-6 px-4 py-8">
        <div className="space-y-2">
          <FilterChips items={[{ label: 'All UAE', href: href({ ...f, emirate: undefined }), active: !f.emirate }, ...EMIRATES.map((e) => ({ label: e.name, href: href({ ...f, emirate: e.slug }), active: f.emirate === e.slug }))]} />
          <FilterChips items={[{ label: 'Any size', href: href({ ...f, bedrooms: undefined }), active: !f.bedrooms }, ...BEDROOM_OPTIONS.map((b) => ({ label: b.value === '0' ? b.label : `${b.label} beds`, href: href({ ...f, bedrooms: b.value }), active: f.bedrooms === b.value }))]} />
          <FilterChips items={[{ label: 'Any type', href: href({ ...f, propertyType: undefined }), active: !f.propertyType }, ...Object.entries(PROPERTY_TYPES).filter(([k]) => k !== 'other').map(([k, v]) => ({ label: v, href: href({ ...f, propertyType: k }), active: f.propertyType === k }))]} />
        </div>
        {guide === null ? (
          <p role="alert" className="rounded-2xl bg-red-50 p-4 text-red-800">The price guide is not available right now. Please try again shortly.</p>
        ) : (
          <>
            <PriceSummary stats={guide.summary} sample={guide.sample} title={`${d.what} · ${f.purpose === 'rent' ? 'yearly rent' : 'sale price'} · ${d.where}`} listingsHref={listingsHref} />
            <div className="grid gap-6 lg:grid-cols-2">
              <PriceTable groupBy={guide.groupBy} groups={guide.groups} linkFor={guide.groupBy === 'emirate' ? (g) => href({ ...f, emirate: g.key }) : undefined} />
              {guide.byBedrooms && <PriceTable groupBy="bedrooms" groups={guide.byBedrooms} linkFor={(g) => href({ ...f, bedrooms: g.key })} />}
            </div>
            <PriceGuideNote windowDays={guide.windowDays} />
          </>
        )}
      </div>
      <Footer />
    </main>
  );
}
