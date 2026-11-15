import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { EMIRATES } from '@/lib/site';

export const GRADIENTS = [
  'from-sky-500 to-blue-700',
  'from-amber-500 to-orange-700',
  'from-emerald-500 to-teal-700',
  'from-rose-500 to-pink-700',
  'from-violet-500 to-indigo-700',
  'from-cyan-500 to-sky-700',
  'from-lime-500 to-green-700',
  'from-fuchsia-500 to-purple-700',
];

// Stable gradient per emirate, matching the homepage tiles.
export function emirateGradient(slug: string): string {
  const i = EMIRATES.findIndex((e) => e.slug === slug);
  return GRADIENTS[(i < 0 ? 0 : i) % GRADIENTS.length];
}

export default function EmiratesGrid() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-14" aria-labelledby="emirates-heading">
      <h2 id="emirates-heading" className="text-3xl font-bold text-gray-900">Shop near you</h2>
      <p className="mt-1 mb-8 text-gray-600">Listings in every emirate across the UAE</p>

      <ul className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {EMIRATES.map((emirate, i) => (
          <li key={emirate.slug}>
            <Link
              href={`/emirates/${emirate.slug}`}
              className={`group relative flex h-32 flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]} p-4 text-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl`}
            >
              <MapPin aria-hidden="true" className="absolute -right-3 -top-3 h-24 w-24 text-white/15 transition group-hover:scale-110" />
              <span className="relative text-lg font-bold">{emirate.name}</span>
              <span className="relative mt-0.5 inline-flex items-center gap-1 text-sm text-white/85">
                Browse listings <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
