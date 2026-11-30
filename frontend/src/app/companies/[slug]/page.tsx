import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, Building2, Globe, MapPin } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingCards from '@/components/ListingCards';
import { absoluteUrl, API_URL, EMIRATES, type ListingSummary } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml } from '@/lib/seo';
import HeroBackdrop from '@/components/HeroBackdrop';

export const revalidate = 600;

type Company = { slug: string; companyName: string; emirate: string | null; about: string | null; website: string | null; verified: boolean; jobs: ListingSummary[] };

async function load(slug: string): Promise<Company | null> {
  try {
    const r = await fetch(`${API_URL}/employers/${encodeURIComponent(slug)}`, { next: { revalidate: 600 } });
    return r.ok ? ((await r.json()).data ?? null) : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await load((await params).slug);
  if (!c) return { title: 'Company not found', robots: { index: false, follow: true } };
  const emirate = EMIRATES.find((e) => e.slug === c.emirate)?.name ?? 'UAE';
  return {
    title: `${c.companyName} jobs in ${emirate}`,
    description: `${c.companyName} is a verified employer on Suqly with ${c.jobs.length} open job${c.jobs.length === 1 ? '' : 's'}. ${c.about ?? ''}`.trim().slice(0, 160),
    alternates: { canonical: absoluteUrl(`/companies/${c.slug}`) },
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  if (!c) notFound();
  const emirate = EMIRATES.find((e) => e.slug === c.emirate)?.name;
  const org = {
    '@context': 'https://schema.org', '@type': 'Organization', name: c.companyName, url: absoluteUrl(`/companies/${c.slug}`),
    ...(c.website ? { sameAs: [c.website] } : {}), ...(c.about ? { description: c.about.slice(0, 500) } : {}),
    ...(emirate ? { address: { '@type': 'PostalAddress', addressLocality: emirate, addressCountry: 'AE' } } : {}),
  };
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(org) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Companies', path: '/companies' }, { name: c.companyName, path: `/companies/${c.slug}` }])) }} />
      <Header />
      <section className="relative isolate overflow-hidden bg-linear-to-br from-sky-700 via-blue-600 to-indigo-600 text-white">
        <HeroBackdrop />
        <div className="max-w-6xl mx-auto px-4 py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-blue-100"><Link href="/companies" className="hover:underline">Companies</Link> / {c.companyName}</nav>
          <div className="mt-4 flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-sky-700"><Building2 className="h-8 w-8" aria-hidden="true" /></span>
            <div className="min-w-0">
              <h1 className="text-3xl font-bold">{c.companyName}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-blue-50">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 font-semibold text-white"><BadgeCheck className="h-4 w-4" aria-hidden="true" /> Verified employer</span>
                {emirate && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden="true" /> {emirate}</span>}
                {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:underline"><Globe className="h-4 w-4" aria-hidden="true" /> {c.website.replace(/^https?:\/\//, '')}</a>}
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {c.about && <div className="rounded-2xl bg-white p-5 ring-1 ring-gray-100"><h2 className="font-semibold text-gray-900">About</h2><p className="mt-2 whitespace-pre-line text-gray-700">{c.about}</p></div>}
        <h2 className="text-xl font-bold text-gray-900">Open jobs ({c.jobs.length})</h2>
        <ListingCards listings={c.jobs} emptyText="No open jobs right now. Check back soon." />
        <p className="text-xs text-gray-500">Suqly checked this company&apos;s UAE trade licence. Real employers never ask you to pay for a job or visa. <Link href="/safety#jobs" className="font-semibold text-sky-700 hover:underline">Job safety tips</Link></p>
      </section>
      <Footer />
    </main>
  );
}
