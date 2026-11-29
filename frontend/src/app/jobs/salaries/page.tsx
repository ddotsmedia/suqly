import type { Metadata } from 'next';
import Link from 'next/link';
import { Banknote } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { absoluteUrl, API_URL, EMIRATES } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';
import { JOB_SECTORS } from '@/lib/verticals';

export const revalidate = 1800;

export const metadata: Metadata = {
  title: 'UAE salary guide by job sector',
  description: 'Typical monthly salaries advertised on Suqly job ads in the UAE over the last 12 months, by sector and emirate.',
  keywords: keywordsFor('salary in UAE', 'average salary Dubai', 'driver salary Dubai', 'accountant salary UAE', 'sales salary Dubai'),
  alternates: { canonical: absoluteUrl('/jobs/salaries') },
};

type Row = { sector: string; emirate: string | null; ads: number; low: number; median: number; high: number };

async function load(): Promise<{ bySector: Row[]; bySectorEmirate: Row[]; ads: number }> {
  try {
    const r = await fetch(`${API_URL}/job-insights/salaries`, { next: { revalidate: 1800 } });
    if (r.ok) return (await r.json()).data;
  } catch {
    /* fall through */
  }
  return { bySector: [], bySectorEmirate: [], ads: 0 };
}

const aed = (n: number) => `AED ${n.toLocaleString('en-US')}`;
const sectorName = (s: string) => JOB_SECTORS[s as keyof typeof JOB_SECTORS] ?? s;
const emirateName = (s: string | null) => EMIRATES.find((e) => e.slug === s)?.name ?? s ?? '';

export default async function SalariesPage() {
  const data = await load();
  const max = Math.max(1, ...data.bySector.map((r) => r.high));
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Jobs', path: '/jobs' }, { name: 'Salary guide', path: '/jobs/salaries' }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Jobs', href: '/jobs' }, { name: 'Salary guide' }]}
        title="UAE salary guide"
        subtitle="What employers on Suqly advertised per month over the last 12 months. Use it to check an offer or set a fair salary."
        icon={Banknote}
        gradient="from-emerald-500 to-sky-600"
        scope={{ category: 'jobs' }}
        searchLabel="Search jobs"
      />
      <section className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {!data.bySector.length ? (
          <div className="rounded-2xl bg-white p-10 text-center ring-1 ring-gray-100">
            <p className="font-semibold text-gray-900">Not enough job ads yet</p>
            <p className="mt-1 text-sm text-gray-500">We show a sector once it has at least 3 job ads with a salary. Check back soon.</p>
            <Link href="/jobs" className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Browse jobs</Link>
          </div>
        ) : (
          <>
            <div className="rounded-2xl bg-white p-5 ring-1 ring-gray-100 sm:p-7">
              <h2 className="text-lg font-bold text-gray-900">By sector, all emirates</h2>
              <p className="mt-1 text-sm text-gray-500">The bar runs from the lower quarter to the upper quarter of advertised salaries; the dot is the middle (median). Based on {data.ads.toLocaleString('en-US')} job ads.</p>
              <ul className="mt-5 space-y-4">
                {data.bySector.map((r) => (
                  <li key={r.sector}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <Link href={`/jobs/${r.sector}`} className="font-semibold text-gray-900 hover:underline">{sectorName(r.sector)}</Link>
                      <span className="text-gray-700"><span className="font-semibold">{aed(r.median)}</span> <span className="text-gray-400">· {r.ads} ads</span></span>
                    </div>
                    <div className="relative mt-1.5 h-2.5 rounded-full bg-gray-100" aria-hidden="true">
                      <div className="absolute h-2.5 rounded-full bg-emerald-200" style={{ left: `${(r.low / max) * 100}%`, width: `${Math.max(1, ((r.high - r.low) / max) * 100)}%` }} />
                      <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-emerald-600" style={{ left: `${(r.median / max) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">Usually {aed(r.low)} to {aed(r.high)} a month</p>
                  </li>
                ))}
              </ul>
            </div>
            {data.bySectorEmirate.length > 0 && (
              <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-gray-100">
                <h2 className="px-5 pt-5 text-lg font-bold text-gray-900 sm:px-7">By sector and emirate</h2>
                <div className="mt-3 overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      <tr><th className="px-5 py-2.5 sm:px-7">Sector</th><th className="px-3 py-2.5">Emirate</th><th className="px-3 py-2.5 text-right">Median / month</th><th className="px-3 py-2.5 text-right">Range</th><th className="px-5 py-2.5 text-right sm:px-7">Ads</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.bySectorEmirate.map((r) => (
                        <tr key={`${r.sector}-${r.emirate}`}>
                          <td className="px-5 py-2.5 font-medium text-gray-900 sm:px-7">{sectorName(r.sector)}</td>
                          <td className="px-3 py-2.5 text-gray-700">{emirateName(r.emirate)}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-gray-900">{aed(r.median)}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right text-gray-600">{r.low.toLocaleString('en-US')}–{r.high.toLocaleString('en-US')}</td>
                          <td className="px-5 py-2.5 text-right text-gray-500 sm:px-7">{r.ads}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
        <p className="text-xs text-gray-500">Figures are advertised starting salaries from job ads on Suqly, rounded to the nearest AED 50. They are not official statistics and do not include allowances unless the employer included them. A sector or emirate appears once it has at least 3 ads.</p>
      </section>
      <Footer />
    </main>
  );
}
