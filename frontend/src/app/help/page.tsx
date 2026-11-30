import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import { LifeBuoy } from 'lucide-react';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata = {
  alternates: { canonical: '/help' },
  title: 'Help Center',
  keywords: keywordsFor(...PAGE_KEYWORDS['/help']),
  description: 'Get help with buying, selling and managing your account on Suqly.',
};

const TOPICS = [
  {
    title: 'Buying on Suqly',
    text: 'Search and filter listings, then open an item to see its details and photos.',
    links: [{ label: 'Browse listings', href: '/listings' }],
  },
  {
    title: 'Selling on Suqly',
    text: 'Sign in, create a listing with clear photos and a fair price, then publish it. Posting ads on Suqly is free.',
    links: [{ label: 'How to sell', href: '/sell' }],
  },
  {
    title: 'Your account',
    text: 'Sign in with your mobile number. We send a one-time code by SMS each time you sign in.',
    links: [{ label: 'Sign in', href: '/auth' }],
  },
  {
    title: 'Managing listings',
    text: 'Manage your listings from your seller dashboard.',
    links: [{ label: 'Seller dashboard', href: '/seller/dashboard' }],
  },
];

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />

      <PageHero title="Help centre" subtitle="Guides for buying, selling and managing your account." icon={LifeBuoy} crumbs={[{ name: 'Home', href: '/' }, { name: 'Help' }]}>
        <Link href="/faq" className="inline-block rounded-xl bg-white px-6 py-3 font-semibold text-gray-900 shadow-md hover:bg-gray-100">
          Read the FAQ
        </Link>
      </PageHero>

      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          {TOPICS.map((t) => (
            <div key={t.title} className="p-6 rounded-xl border border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">{t.title}</h2>
              <p className="text-gray-600 mb-4">{t.text}</p>
              <div className="flex flex-wrap gap-4">
                {t.links.map((l) => (
                  <Link key={l.href} href={l.href} className="text-blue-600 font-semibold hover:text-blue-700">
                    {l.label} →
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
