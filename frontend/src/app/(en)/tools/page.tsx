import type { Metadata } from 'next';
import Link from 'next/link';
import { Calculator, Car, Home, LineChart, MapPin, BadgeCheck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Free tools: car value, rent vs buy, price guides',
  description: "Free UAE tools: what's my car worth, rent or buy calculator, price guides for cars and property, and Dubai area guides.",
  alternates: { canonical: absoluteUrl('/tools') },
};

const TOOLS = [
  { href: '/tools/car-value', title: "What's my car worth?", text: 'An asking-price range for your car from similar ads.', icon: Car, tone: 'from-blue-500 to-indigo-600' },
  { href: '/tools/rent-vs-buy', title: 'Rent or buy?', text: 'Compare renting with buying a home over the years you plan to stay.', icon: Home, tone: 'from-emerald-500 to-teal-600' },
  { href: '/sold', title: 'Sold prices', text: 'What similar items, cars and homes actually sold for on Suqly.', icon: BadgeCheck, tone: 'from-emerald-600 to-teal-700' },
  { href: '/price-guide', title: 'Price guides', text: 'Typical prices of cars and rents by make, model and area.', icon: LineChart, tone: 'from-amber-500 to-orange-600' },
  { href: '/communities/dubai-marina', title: 'Dubai area guides', text: 'What each area is like, typical rents and the latest ads.', icon: MapPin, tone: 'from-rose-500 to-pink-600' },
];

export default function ToolsPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="Free tools" subtitle="Quick answers before you buy, sell or rent." icon={Calculator} gradient="from-indigo-950 via-violet-800 to-fuchsia-600" crumbs={[{ name: 'Home', href: '/' }, { name: 'Tools' }]} />
      <section className="mx-auto max-w-5xl px-4 py-10">
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="flex h-full gap-4 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${t.tone} text-white`}><t.icon className="h-6 w-6" aria-hidden="true" /></span>
                <span><b className="block text-gray-900">{t.title}</b><span className="text-sm text-gray-600">{t.text}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Footer />
    </main>
  );
}
