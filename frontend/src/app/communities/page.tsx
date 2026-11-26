import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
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
    <main className="min-h-screen bg-white">
      <Header />
      <section className="max-w-5xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Area guides</h1>
        <p className="text-gray-700 mb-10">What each area is like, typical rents, and the latest ads.</p>
        {EMIRATE_ORDER.map((emirate) => (
          <section key={emirate} className="mb-10" aria-labelledby={`areas-${emirate}`}>
            <h2 id={`areas-${emirate}`} className="mb-4 text-2xl font-bold text-gray-900">{findEmirate(emirate)?.name ?? emirate}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {COMMUNITIES.filter((a) => a.emirate === emirate).map((area) => (
                <li key={area.slug}>
                  <Link href={`/communities/${area.slug}`} className="block border rounded-lg p-5 text-gray-900 font-semibold hover:shadow-xs transition">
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
