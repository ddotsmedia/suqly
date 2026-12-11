import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Building2 } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { absoluteUrl, API_URL, EMIRATES } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Verified employers hiring in the UAE',
  description: 'Companies on Suqly whose trade licence we have checked, with their open jobs in Dubai, Abu Dhabi, Sharjah and across the UAE.',
  keywords: keywordsFor('companies hiring in UAE', 'verified employers UAE', 'companies hiring Dubai'),
  alternates: { canonical: absoluteUrl('/companies') },
};

type Company = { slug: string; companyName: string; emirate: string | null; jobs: number };

async function load(): Promise<Company[]> {
  try {
    const r = await fetch(`${API_URL}/employers`, { next: { revalidate: 600 } });
    return r.ok ? ((await r.json()).data ?? []) : [];
  } catch {
    return [];
  }
}

export default async function CompaniesPage() {
  const companies = await load();
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Jobs', path: '/jobs' }, { name: 'Companies', path: '/companies' }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Jobs', href: '/jobs' }, { name: 'Companies' }]}
        title="Verified employers"
        subtitle="Companies whose trade licence Suqly has checked. See who's hiring and apply for free."
        icon={Building2}
        gradient="from-sky-600 to-indigo-600"
        scope={{ category: 'jobs' }}
        searchLabel="Search jobs"
      />
      <section className="max-w-6xl mx-auto px-4 py-8">
        {!companies.length ? (
          <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-gray-100">
            <p className="font-semibold text-gray-900">No verified companies yet</p>
            <p className="mt-1 text-sm text-gray-500">Employers can verify their trade licence from their company profile.</p>
            <Link href="/account/employer" className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Verify your company</Link>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {companies.map((c) => (
              <li key={c.slug}>
                <Link href={`/companies/${c.slug}`} className="flex h-full items-start gap-3 rounded-2xl bg-white p-5 ring-1 ring-gray-100 transition hover:ring-sky-300">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-lg font-bold text-sky-700">{c.companyName.slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-semibold text-gray-900"><span className="truncate">{c.companyName}</span><BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Verified" /></span>
                    <span className="mt-0.5 block text-sm text-gray-500">
                      {[EMIRATES.find((e) => e.slug === c.emirate)?.name, `${c.jobs} open job${c.jobs === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-8 text-sm text-gray-600">Hiring? <Link href="/account/employer" className="font-semibold text-sky-700 hover:underline">Verify your company</Link> to get the badge on your job ads.</p>
      </section>
      <Footer />
    </main>
  );
}
