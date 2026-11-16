import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Newspaper } from 'lucide-react';
import BrowseHero from '@/components/BrowseHero';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { absoluteUrl } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { readingMinutes, sortedArticles } from '@/lib/blog';

export const metadata: Metadata = {
  title: 'Suqly blog: guides for buying, selling and renting in the UAE',
  description: 'Practical guides to buying a used car, selling fast, renting in Dubai and staying safe on classifieds in the UAE.',
  keywords: keywordsFor('buying used car UAE', 'renting in Dubai guide', 'avoid online scams UAE', 'selling tips'),
  alternates: { canonical: absoluteUrl('/blog') },
};

const TOPIC_TONE: Record<string, string> = {
  Safety: 'bg-rose-100 text-rose-800',
  Buying: 'bg-blue-100 text-blue-800',
  Selling: 'bg-amber-100 text-amber-900',
  Property: 'bg-emerald-100 text-emerald-800',
};

const formatDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function BlogPage() {
  const [lead, ...rest] = sortedArticles();
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <BrowseHero
        crumbs={[{ name: 'Home', href: '/' }, { name: 'Blog' }]}
        title="Guides and tips"
        subtitle="Practical advice for buying, selling and renting in the UAE, from the Suqly team."
        icon={Newspaper}
        gradient="from-rose-600 to-pink-700"
        scope={{}}
        searchLabel="Search all ads"
      />
      <div className="max-w-6xl mx-auto px-4 py-10">
        <Link href={`/blog/${lead.slug}`} className="group block rounded-3xl bg-white p-8 shadow-xs ring-1 ring-gray-100 transition hover:shadow-lg md:p-10">
          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${TOPIC_TONE[lead.topic]}`}>{lead.topic}</span>
          <h2 className="mt-4 text-3xl font-extrabold text-gray-900 group-hover:text-blue-700 md:text-4xl">{lead.title}</h2>
          <p className="mt-3 max-w-3xl text-lg text-gray-600">{lead.description}</p>
          <p className="mt-5 flex items-center gap-2 text-sm text-gray-500">
            <time dateTime={lead.published}>{formatDate(lead.published)}</time> · {readingMinutes(lead)} min read
            <ArrowRight className="h-4 w-4 text-blue-700 transition group-hover:translate-x-1" aria-hidden="true" />
          </p>
        </Link>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((a) => (
            <li key={a.slug}>
              <Link href={`/blog/${a.slug}`} className="group flex h-full flex-col rounded-3xl bg-white p-6 shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-1 hover:shadow-lg">
                <span className={`self-start rounded-full px-3 py-1 text-xs font-semibold ${TOPIC_TONE[a.topic]}`}>{a.topic}</span>
                <h2 className="mt-3 text-xl font-bold text-gray-900 group-hover:text-blue-700">{a.title}</h2>
                <p className="mt-2 flex-1 text-gray-600">{a.description}</p>
                <p className="mt-4 text-sm text-gray-500"><time dateTime={a.published}>{formatDate(a.published)}</time> · {readingMinutes(a)} min read</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Footer />
    </main>
  );
}
