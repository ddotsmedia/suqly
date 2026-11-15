import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { CATEGORY_FALLBACK, CATEGORY_STYLE } from '@/components/CategoriesGrid';
import { emirateGradient } from '@/components/EmiratesGrid';

// Category tiles linking to `hrefFor(slug)`.
export function CategoryTiles({
  title,
  categories,
  hrefFor,
}: {
  title: string;
  categories: readonly { slug: string; name: string }[];
  hrefFor: (slug: string) => string;
}) {
  return (
    <section className="max-w-6xl mx-auto px-4 pb-12">
      <h2 className="text-xl font-bold text-gray-900 mb-4">{title}</h2>
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {categories.map((c) => {
          const style = CATEGORY_STYLE[c.slug] ?? CATEGORY_FALLBACK;
          const Icon = style.icon;
          return (
            <li key={c.slug}>
              <Link
                href={hrefFor(c.slug)}
                className="group flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-gray-100 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${style.tile} text-white`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-semibold text-gray-800 group-hover:text-indigo-700">{c.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Emirate tiles linking to `hrefFor(slug)`.
export function EmirateTiles({
  title,
  emirates,
  hrefFor,
}: {
  title: string;
  emirates: readonly { slug: string; name: string }[];
  hrefFor: (slug: string) => string;
}) {
  return (
    <section className="max-w-6xl mx-auto px-4 pb-12">
      <h2 className="text-xl font-bold text-gray-900 mb-4">{title}</h2>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {emirates.map((e) => (
          <li key={e.slug}>
            <Link
              href={hrefFor(e.slug)}
              className={`group relative flex h-20 items-end overflow-hidden rounded-2xl bg-gradient-to-br ${emirateGradient(e.slug)} p-3 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg`}
            >
              <MapPin className="absolute -right-2 -top-2 h-16 w-16 text-white/15 transition group-hover:scale-110" aria-hidden="true" />
              <span className="relative font-bold">{e.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
