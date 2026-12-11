import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import { Map, MapPin } from 'lucide-react';
import { absoluteUrl, COMMUNITIES, findEmirate } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Area guides: Dubai, Abu Dhabi and Sharjah',
  keywords: keywordsFor(...PAGE_KEYWORDS['/communities'], 'Abu Dhabi areas', 'Sharjah areas', 'where to live in the UAE'),
  description: 'Guides to popular areas in Dubai, Abu Dhabi and Sharjah: what each area is like, typical rents and the latest ads.',
  alternates: { canonical: absoluteUrl('/communities') },
};

const EMIRATE_ORDER = ['dubai', 'abudhabi', 'sharjah'] as const;

export default function CommunitiesIndexPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="Area guides" subtitle="What each area is like, typical rents, and the latest ads." icon={Map} gradient="from-emerald-900 via-teal-700 to-sky-600" crumbs={[{ name: 'Home', href: '/' }, { name: 'Area guides' }]} />
      <section className="max-w-6xl mx-auto px-4 py-10">
        {EMIRATE_ORDER.map((emirate) => (
          <section key={emirate} className="mb-10" aria-labelledby={`areas-${emirate}`}>
            <h2 id={`areas-${emirate}`} className="mb-4 text-2xl font-bold text-gray-900">{findEmirate(emirate)?.name ?? emirate}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {COMMUNITIES.filter((a) => a.emirate === emirate).map((area) => (
                <li key={area.slug}>
                  <Link href={`/communities/${area.slug}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 font-semibold text-gray-900 shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-teal-200">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-teal-500 to-sky-600 text-white"><MapPin className="h-5 w-5" aria-hidden="true" /></span>
                    {area.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
      <Footer />
    </main>
  );
}
