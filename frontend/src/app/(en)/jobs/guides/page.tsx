import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GratuityCalculator from '@/components/jobs/GratuityCalculator';
import { absoluteUrl } from '@/lib/site';
import { breadcrumbJsonLd, jsonLdHtml, keywordsFor } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Working in the UAE: job guides and gratuity calculator',
  description: 'Plain guides for job seekers in the UAE: visas and work permits, probation and notice periods, end-of-service gratuity, and how to check a job offer with MoHRE.',
  keywords: keywordsFor('gratuity calculator UAE', 'UAE notice period', 'UAE probation period', 'work permit UAE', 'check job offer MOHRE'),
  alternates: { canonical: absoluteUrl('/jobs/guides') },
};

const GUIDES: { id: string; title: string; points: React.ReactNode[] }[] = [
  {
    id: 'visa',
    title: 'Visas and work permits',
    points: [
      'To work for a private company you need a work permit and residence visa arranged by the employer (or a valid freelance / Green visa if you work for yourself).',
      'You can look for a job on a visit or job-seeker visa, but you cannot legally start work until the employer has your work permit.',
      'The employer pays for the work permit and visa. If someone asks you to pay for your own visa or permit to get a job, treat it as a warning sign.',
    ],
  },
  {
    id: 'probation',
    title: 'Probation and notice periods',
    points: [
      'Probation can last up to 6 months, and you cannot be put on probation again by the same employer.',
      'During probation the employer must give 14 days’ written notice. If you leave to join another UAE employer, give 1 month’s notice; if you leave the UAE, 14 days.',
      'After probation, the notice period is the one in your contract: at least 30 days and no more than 90 days.',
    ],
  },
  {
    id: 'gratuity',
    title: 'End-of-service gratuity',
    points: [
      'After at least 1 year of continuous service you are owed a gratuity based on your last basic salary.',
      '21 days’ basic salary for each of the first 5 years, then 30 days for each year after that, and a share for part of a year.',
      'The total cannot be more than 2 years’ salary. It is due whether you resign or are let go. Use the calculator below for an estimate.',
    ],
  },
  {
    id: 'offer',
    title: 'Check a job offer',
    points: [
      'Offers issued through MoHRE carry a serial number and barcode. Check them on the MoHRE website or the MOHRE UAE app, or call 600 590000.',
      <>Stop if a recruiter asks for a fee, asks you to open a bank account or move money, or will only talk on WhatsApp. <Link key="s" href="/safety#jobs" className="font-semibold text-sky-700 underline">The five warning signs</Link></>,
      'Read the contract before you sign: job title, basic salary and allowances, working hours, leave and notice period.',
    ],
  },
];

export default function JobGuidesPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Jobs', path: '/jobs' }, { name: 'Guides', path: '/jobs/guides' }])) }} />
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Jobs', href: '/jobs' }, { name: 'Guides' }]}
        title="Working in the UAE"
        subtitle="Short, plain guides for job seekers, and a gratuity calculator."
        icon={BookOpen}
        gradient="from-indigo-500 to-sky-600"
        scope={{ category: 'jobs' }}
        searchLabel="Search jobs"
      />
      <section className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <nav aria-label="On this page" className="flex flex-wrap gap-2">
          {GUIDES.map((g) => <a key={g.id} href={`#${g.id}`} className="rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 ring-1 ring-gray-200 hover:ring-sky-400">{g.title}</a>)}
          <a href="#calculator" className="rounded-full bg-emerald-50 px-3.5 py-1.5 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">Gratuity calculator</a>
        </nav>
        {GUIDES.map((g) => (
          <article key={g.id} id={g.id} className="scroll-mt-20 rounded-2xl bg-white p-5 ring-1 ring-gray-100 sm:p-7">
            <h2 className="text-lg font-bold text-gray-900">{g.title}</h2>
            <ul className="mt-3 space-y-2">
              {g.points.map((p, i) => <li key={i} className="flex gap-3 text-gray-700"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-600" aria-hidden="true" />{p}</li>)}
            </ul>
          </article>
        ))}
        <div id="calculator" className="scroll-mt-20"><GratuityCalculator /></div>
        <p className="text-xs text-gray-500">General information based on UAE Federal Decree-Law No. 33 of 2021 for the private sector. It is not legal advice; free zones such as DIFC and ADGM have their own rules. For your case, contact MoHRE on 600 590000.</p>
      </section>
      <Footer />
    </main>
  );
}
