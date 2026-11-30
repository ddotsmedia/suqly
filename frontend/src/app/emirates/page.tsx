import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import { emirateGradient } from '@/components/EmiratesGrid';
import { MapPin } from 'lucide-react';
import { absoluteUrl, EMIRATES } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Browse by Emirate',
  keywords: keywordsFor(...PAGE_KEYWORDS['/emirates']),
  description: 'Browse classified listings in every emirate of the UAE on Suqly.',
  alternates: { canonical: absoluteUrl('/emirates') },
};

export default function EmiratesIndexPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="Browse by emirate" subtitle="Choose an emirate to see what people are selling near you." icon={MapPin} gradient="from-teal-900 via-emerald-700 to-cyan-600" crumbs={[{ name: 'Home', href: '/' }, { name: 'Emirates' }]} />
      <section className="max-w-6xl mx-auto px-4 py-10">
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {EMIRATES.map((emirate) => (
            <li key={emirate.slug}>
              <Link href={`/emirates/${emirate.slug}`} className={`group relative flex h-40 flex-col justify-end overflow-hidden rounded-3xl bg-linear-to-br ${emirateGradient(emirate.slug)} p-5 text-white shadow-md transition hover:-translate-y-1 hover:shadow-xl`}>
                <MapPin className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 text-white/15 transition group-hover:scale-110" aria-hidden="true" />
                <span className="text-xl font-bold">{emirate.name}</span>
                <span className="text-sm text-white/85">Browse listings →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Footer />
    </main>
  );
}
