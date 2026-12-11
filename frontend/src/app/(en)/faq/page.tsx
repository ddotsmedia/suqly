import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import { CircleHelp } from 'lucide-react';
import { jsonLdHtml } from '@/lib/seo';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata = {
  alternates: { canonical: '/faq' },
  title: 'FAQ',
  keywords: keywordsFor(...PAGE_KEYWORDS['/faq']),
  description: 'Answers to common questions about buying and selling on Suqly.',
};

const FAQS = [
  {
    q: 'What is Suqly?',
    a: 'Suqly is an online marketplace in the UAE where people buy and sell items and services. You can browse listings for free.',
  },
  {
    q: 'Do I need an account to browse?',
    a: 'No. You can browse listings without signing in. You need an account to contact sellers, save items, or post a listing.',
  },
  {
    q: 'How do I sign in?',
    a: 'Enter your mobile number and we will send you a one-time code by SMS. Enter the code to sign in.',
  },
  {
    q: 'How do I post a listing?',
    a: 'Sign in, choose Sell, and fill in the details of your item. You can add photos, a price and a description before you publish.',
  },
  {
    q: 'How do I contact a seller?',
    a: 'Open a listing and use the contact options on the page. Be careful about what you share before you have checked the item.',
  },
  {
    q: 'How do I find something specific?',
    a: 'Use the search and filters on the Listings page to narrow results by category, location and price.',
  },
  {
    q: 'How do I edit or remove my listing?',
    a: 'Manage your listings from your seller dashboard.',
  },
  {
    q: 'Does it cost anything to sell on Suqly?',
    a: 'No. Posting ads, messaging buyers and selling on Suqly is completely free.',
  },
];

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
};

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(faqJsonLd) }}
      />
      <Header />

      <PageHero title="Frequently asked questions" subtitle="Quick answers about using Suqly." icon={CircleHelp} crumbs={[{ name: 'Home', href: '/' }, { name: 'FAQ' }]} />

      <section className="py-12 px-4">
        <div className="max-w-3xl mx-auto divide-y divide-gray-100 rounded-3xl bg-white px-6 shadow-xs ring-1 ring-gray-100 sm:px-8">
          {FAQS.map((item) => (
            <details key={item.q} className="group py-5">
              <summary className="cursor-pointer list-none flex justify-between items-center font-semibold text-gray-900">
                {item.q}
                <span className="ml-4 text-blue-600 group-open:rotate-45 transition-transform text-2xl leading-none">+</span>
              </summary>
              <p className="mt-3 text-gray-600">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
