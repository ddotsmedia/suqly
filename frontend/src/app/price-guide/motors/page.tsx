import type { Metadata } from 'next';
import Link from 'next/link';
import { Car, ChevronRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { PriceGuideNote, PriceSummary, PriceTable } from '@/components/PriceGuideView';
import { absoluteUrl, EMIRATES, findEmirate } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { fetchPriceGuide } from '@/lib/price-guide';
import { CAR_MAKES } from '@/lib/verticals';
import HeroBackdrop from '@/components/HeroBackdrop';

type SP = Promise<{ make?: string; model?: string; emirate?: string }>;

const clean = (v: string | undefined, max: number) => (v && v.trim() ? v.trim().slice(0, max) : undefined);

function readFilters(sp: Awaited<SP>) {
  const make = clean(sp.make, 40);
  return {
    make,
    model: make ? clean(sp.model, 60) : undefined,
    emirate: sp.emirate && findEmirate(sp.emirate) ? sp.emirate : undefined,
  };
}

function href(f: { make?: string; model?: string; emirate?: string }, base = '/price-guide/motors') {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) q.set(k, v);
  return q.size ? `${base}?${q}` : base;
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const f = readFilters(await searchParams);
  const subject = [f.make, f.model].filter(Boolean).join(' ') || 'used car';
  const where = f.emirate ? findEmirate(f.emirate)!.name : 'the UAE';
  return {
    title: `${subject.replace(/^\w/, (c) => c.toUpperCase())} prices in ${where}`,
    description: `What ${subject} sellers are asking in ${where}: typical price, price range and a breakdown by ${f.model ? 'year' : f.make ? 'model' : 'make'}, from real Suqly ads.`,
    keywords: keywordsFor('car prices UAE', 'used car value Dubai', `${subject} price UAE`),
    alternates: { canonical: absoluteUrl(href({ make: f.make, model: f.model })) },
  };
}

export default async function MotorsPriceGuide({ searchParams }: { searchParams: SP }) {
  const f = readFilters(await searchParams);
  const guide = await fetchPriceGuide('motors', f);
  const subject = [f.make, f.model].filter(Boolean).join(' ');
  const where = f.emirate ? findEmirate(f.emirate)!.name : 'the UAE';
  const listingsHref = href(f, '/motors');
  const linkFor = guide?.groupBy === 'make'
    ? (g: { label: string }) => href({ make: g.label, emirate: f.emirate })
    : guide?.groupBy === 'model'
      ? (g: { label: string }) => href({ make: f.make, model: g.label, emirate: f.emirate })
      : undefined;

  const field = 'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900';
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-blue-600 to-indigo-700 text-white">
        <HeroBackdrop />
        <div className="max-w-5xl mx-auto px-4 py-10">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-white/80">
              <li><Link href="/" className="hover:underline">Home</Link></li>
              <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><Link href="/price-guide" className="hover:underline">Price guide</Link></li>
              <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><Link href={href({ emirate: f.emirate })} className="hover:underline">Cars</Link></li>
              {f.make && <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><Link href={href({ make: f.make, emirate: f.emirate })} className="hover:underline">{f.make}</Link></li>}
              {f.model && <li className="flex items-center gap-1"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /><span>{f.model}</span></li>}
            </ol>
          </nav>
          <h1 className="mt-4 flex items-center gap-3 text-3xl font-extrabold md:text-4xl">
            <Car className="h-8 w-8" aria-hidden="true" /> {subject ? `${subject} prices` : 'Car price guide'} in {where}
          </h1>
          <form action="/price-guide/motors" className="mt-6 grid gap-3 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 sm:grid-cols-4">
            <label className="text-sm">
              <span className="mb-1 block text-white/85">Make</span>
              <select name="make" defaultValue={f.make ?? ''} className={field}>
                <option value="">Any make</option>
                {CAR_MAKES.filter((m) => m !== 'Other').map((m) => <option key={m} value={m}>{m}</option>)}
                {f.make && !CAR_MAKES.includes(f.make as (typeof CAR_MAKES)[number]) && <option value={f.make}>{f.make}</option>}
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-white/85">Model</span>
              <input name="model" defaultValue={f.model ?? ''} placeholder="e.g. Camry" maxLength={60} className={field} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-white/85">Emirate</span>
              <select name="emirate" defaultValue={f.emirate ?? ''} className={field}>
                <option value="">All UAE</option>
                {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
              </select>
            </label>
            <button type="submit" className="self-end rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-amber-950 hover:bg-amber-300">Check prices</button>
          </form>
        </div>
      </section>
      <div className="max-w-5xl mx-auto space-y-6 px-4 py-8">
        {guide === null ? (
          <p role="alert" className="rounded-2xl bg-red-50 p-4 text-red-800">The price guide is not available right now. Please try again shortly.</p>
        ) : (
          <>
            <PriceSummary stats={guide.summary} sample={guide.sample} title={`${subject || 'Cars'} · ${where}`} listingsHref={listingsHref} />
            <PriceTable groupBy={guide.groupBy} groups={guide.groups} linkFor={linkFor} />
            <PriceGuideNote windowDays={guide.windowDays} />
          </>
        )}
        <div className="rounded-3xl bg-white p-6 shadow-xs ring-1 ring-gray-100">
          <p className="font-bold text-gray-900">Selling your car?</p>
          <p className="mt-1 text-gray-600">Price it near the typical asking price to get messages faster.</p>
          <Link href="/sell/new" className="mt-3 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">Post a free ad</Link>
        </div>
      </div>
      <Footer />
    </main>
  );
}
