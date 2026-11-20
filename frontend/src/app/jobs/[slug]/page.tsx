import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { BriefcaseBusiness } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, EMIRATES } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { JOB_SECTORS } from '@/lib/verticals';

// One page per emirate (/jobs/dubai) and per sector (/jobs/driving).
function resolve(slug: string): { kind: 'emirate' | 'sector'; name: string; fixed: Record<string, string> } | null {
  const emirate = EMIRATES.find((e) => e.slug === slug);
  if (emirate) return { kind: 'emirate', name: emirate.name, fixed: { emirate: emirate.slug } };
  if (slug in JOB_SECTORS && slug !== 'other') return { kind: 'sector', name: JOB_SECTORS[slug as keyof typeof JOB_SECTORS], fixed: { sector: slug } };
  return null;
}

export function generateStaticParams() {
  return [...EMIRATES.map((e) => ({ slug: e.slug })), ...Object.keys(JOB_SECTORS).filter((k) => k !== 'other').map((slug) => ({ slug }))];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = resolve(slug);
  if (!r) return { title: 'Not found' };
  const title = r.kind === 'emirate' ? `Jobs in ${r.name}` : `${r.name} jobs in the UAE`;
  return {
    title,
    description: `${title}: latest vacancies from employers and recruiters, with salary, job type and visa details. Apply by message on Suqly.`,
    keywords: keywordsFor(r.kind === 'emirate' ? `jobs in ${r.name}` : `${r.name} jobs UAE`, r.kind === 'emirate' ? `vacancies ${r.name}` : `${r.name} jobs Dubai`),
    alternates: { canonical: absoluteUrl(`/jobs/${slug}`) },
  };
}

export default async function JobsSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = resolve(slug);
  if (!r) notFound();
  const heading = r.kind === 'emirate' ? `Jobs in ${r.name}` : `${r.name} jobs in the UAE`;
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Jobs', path: '/jobs' }, { name: heading, path: `/jobs/${slug}` }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Jobs', href: '/jobs' }, { name: heading }]}
        title={heading}
        subtitle="Filter by salary, job type, experience and visa, then message the employer directly."
        icon={BriefcaseBusiness}
        gradient="from-sky-500 to-indigo-600"
        scope={{ category: 'jobs', ...(r.kind === 'emirate' ? { emirate: slug } : {}) }}
        searchLabel="Search jobs"
      />
      <nav aria-label="Other job pages" className="max-w-7xl mx-auto px-4 pt-6">
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {EMIRATES.filter((e) => e.slug !== slug).map((e) => (
            <li key={e.slug}><Link href={`/jobs/${e.slug}`} className="inline-block whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-sky-400">Jobs in {e.name}</Link></li>
          ))}
        </ul>
      </nav>
      <Suspense>
        <VerticalBrowser vertical="jobs" fixed={r.fixed} />
      </Suspense>
      <Footer />
    </main>
  );
}
