import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ShieldAlert, Wrench } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, EMIRATES } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { SERVICE_TYPES } from '@/lib/verticals';

export const metadata: Metadata = {
  title: 'Home and local services in the UAE: movers, cleaning, AC repair',
  description: 'Find movers, cleaners, AC technicians, handymen, plumbers and more across the UAE. Compare rates, check licences and message providers directly on Suqly.',
  keywords: keywordsFor('movers Dubai', 'cleaning services Dubai', 'AC repair Dubai', 'handyman Dubai', 'plumber Sharjah', 'pest control Abu Dhabi', 'home services UAE'),
  alternates: { canonical: absoluteUrl('/services') },
};

export default function ServicesHub() {
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Services' }]}
        title="Local services in the UAE"
        subtitle="Movers, cleaners, AC technicians, handymen and more. Compare rates and message providers directly."
        icon={Wrench}
        gradient="from-teal-500 to-emerald-600"
        scope={{ category: 'services' }}
        searchLabel="Search services, e.g. movers, deep cleaning"
      />
      <section className="max-w-7xl mx-auto px-4 pt-6 space-y-3">
        <nav aria-label="Services by type">
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries(SERVICE_TYPES).filter(([k]) => k !== 'other').map(([k, name]) => (
              <li key={k}>
                <Link href={`/services/${k}`} className="block h-full rounded-xl bg-white px-3 py-3 text-sm font-semibold text-gray-800 ring-1 ring-gray-200 hover:ring-teal-400">{name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Services by emirate">
          <ul className="flex flex-wrap gap-2">
            {EMIRATES.map((e) => (
              <li key={e.slug}>
                <Link href={`/services/${e.slug}`} className="inline-block rounded-full bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-800 ring-1 ring-teal-100 hover:bg-teal-100">Services in {e.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Agree the price before work starts and avoid paying the full amount upfront. <Link href="/safety" className="font-semibold underline">Safety tips</Link></span>
        </p>
        <p className="text-sm text-gray-600">Offer a service? <Link href="/sell/new?category=services" className="font-semibold text-teal-700 hover:underline">List it for free</Link></p>
      </section>
      <Suspense>
        <VerticalBrowser vertical="services" />
      </Suspense>
      <Footer />
    </main>
  );
}
