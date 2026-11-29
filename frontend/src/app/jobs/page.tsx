import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BriefcaseBusiness, ShieldAlert } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import VerticalBrowser from '@/components/VerticalBrowser';
import { absoluteUrl, EMIRATES } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { JOB_SECTORS } from '@/lib/verticals';

export const metadata: Metadata = {
  title: 'Jobs in the UAE: Dubai, Abu Dhabi, Sharjah',
  description: 'Latest jobs in the UAE from employers and recruiters. Filter by sector, salary, job type, experience and visa, then message the employer directly.',
  keywords: keywordsFor('jobs in UAE', 'jobs in Dubai', 'jobs in Abu Dhabi', 'jobs in Sharjah', 'driver jobs Dubai', 'sales jobs Dubai', 'jobs with visa UAE', 'part time jobs Dubai'),
  alternates: { canonical: absoluteUrl('/jobs') },
};

export default function JobsHub() {
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Jobs', path: '/jobs' }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Jobs' }]}
        title="Jobs in the UAE"
        subtitle="Jobs from employers and recruiters across all seven emirates. Message the employer directly, for free."
        icon={BriefcaseBusiness}
        gradient="from-sky-500 to-indigo-600"
        scope={{ category: 'jobs' }}
        searchLabel="Search jobs, e.g. driver, accountant"
      />
      <section className="max-w-7xl mx-auto px-4 pt-6 space-y-3">
        <nav aria-label="Jobs by emirate">
          <ul className="flex flex-wrap gap-2">
            {EMIRATES.map((e) => (
              <li key={e.slug}>
                <Link href={`/jobs/${e.slug}`} className="inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:ring-sky-400">Jobs in {e.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Job tools">
          <ul className="flex flex-wrap gap-2">
            {[['/jobs?walkIn=true', 'Walk-in interviews'], ['/jobs/salaries', 'Salary guide'], ['/jobs/guides', 'Visa, notice and gratuity guide'], ['/companies', 'Verified employers']].map(([href, text]) => (
              <li key={href}><Link href={href} className="inline-block rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100">{text}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Jobs by sector">
          <ul className="flex flex-wrap gap-2">
            {Object.entries(JOB_SECTORS).filter(([k]) => k !== 'other').map(([k, name]) => (
              <li key={k}>
                <Link href={`/jobs/${k}`} className="inline-block rounded-full bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-800 ring-1 ring-sky-100 hover:bg-sky-100">{name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Real employers never ask you to pay for a job, visa or training. <Link href="/safety#jobs" className="font-semibold underline">How to spot job scams</Link></span>
        </p>
        <p className="text-sm text-gray-600">Hiring? <Link href="/sell/new?category=jobs" className="font-semibold text-sky-700 hover:underline">Post a job for free</Link> · <Link href="/account/employer" className="font-semibold text-sky-700 hover:underline">Verify your company</Link> · <Link href="/companies" className="font-semibold text-sky-700 hover:underline">Verified employers</Link></p>
      </section>
      <Suspense>
        <VerticalBrowser vertical="jobs" />
      </Suspense>
      <Footer />
    </main>
  );
}
