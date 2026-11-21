import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Wrench } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, EMIRATES } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { SERVICE_TYPES } from '@/lib/verticals';

// One page per emirate (/services/dubai) and per service type (/services/movers).
function resolve(slug: string): { kind: 'emirate' | 'type'; name: string; fixed: Record<string, string> } | null {
  const emirate = EMIRATES.find((e) => e.slug === slug);
  if (emirate) return { kind: 'emirate', name: emirate.name, fixed: { emirate: emirate.slug } };
  if (slug in SERVICE_TYPES && slug !== 'other') return { kind: 'type', name: SERVICE_TYPES[slug as keyof typeof SERVICE_TYPES], fixed: { serviceType: slug } };
  return null;
}

export function generateStaticParams() {
  return [...EMIRATES.map((e) => ({ slug: e.slug })), ...Object.keys(SERVICE_TYPES).filter((k) => k !== 'other').map((slug) => ({ slug }))];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = resolve(slug);
  if (!r) return { title: 'Not found' };
  const title = r.kind === 'emirate' ? `Home and local services in ${r.name}` : `${r.name} in Dubai and the UAE`;
  return {
    title,
    description: `${title}: compare rates, check trade licences and same-day availability, then message providers directly on Suqly.`,
    keywords: keywordsFor(r.kind === 'emirate' ? `services ${r.name}` : `${r.name} Dubai`, r.kind === 'emirate' ? `handyman ${r.name}` : `${r.name} Sharjah`, r.kind === 'emirate' ? `movers ${r.name}` : `${r.name} Abu Dhabi`),
    alternates: { canonical: absoluteUrl(`/services/${slug}`) },
  };
}

export default async function ServicesSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = resolve(slug);
  if (!r) notFound();
  const heading = r.kind === 'emirate' ? `Services in ${r.name}` : `${r.name} in the UAE`;
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: heading, path: `/services/${slug}` }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Services', href: '/services' }, { name: heading }]}
        title={heading}
        subtitle="Compare rates, licences and same-day availability, then message the provider directly."
        icon={Wrench}
        gradient="from-teal-500 to-emerald-600"
        scope={{ category: 'services', ...(r.kind === 'emirate' ? { emirate: slug } : {}) }}
        searchLabel="Search services"
      />
      <nav aria-label="Other service pages" className="max-w-7xl mx-auto px-4 pt-6">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {r.kind === 'emirate'
            ? Object.entries(SERVICE_TYPES).filter(([k]) => k !== 'other').map(([k, n]) => (
                <li key={k}><Link href={`/services/${k}`} className="inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-teal-400">{n}</Link></li>
              ))
            : EMIRATES.map((e) => (
                <li key={e.slug}><Link href={`/services/${e.slug}`} className="inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-teal-400">Services in {e.name}</Link></li>
              ))}
        </ul>
      </nav>
      <Suspense>
        <VerticalBrowser vertical="services" fixed={r.fixed} />
      </Suspense>
      <Footer />
    </main>
  );
}
