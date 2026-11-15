import Link from 'next/link';
import { ArrowRight, Briefcase, Building2, Car, House, ShoppingBag, Wrench, type LucideIcon } from 'lucide-react';
import { CATEGORIES } from '@/lib/site';

export const CATEGORY_STYLE: Record<string, { icon: LucideIcon; tile: string; ring: string }> = {
  goods: { icon: ShoppingBag, tile: 'from-pink-500 to-rose-500', ring: 'hover:ring-rose-200' },
  property: { icon: House, tile: 'from-emerald-500 to-teal-500', ring: 'hover:ring-emerald-200' },
  motors: { icon: Car, tile: 'from-blue-500 to-indigo-500', ring: 'hover:ring-blue-200' },
  jobs: { icon: Briefcase, tile: 'from-amber-500 to-orange-500', ring: 'hover:ring-amber-200' },
  services: { icon: Wrench, tile: 'from-violet-500 to-purple-500', ring: 'hover:ring-violet-200' },
  businesses: { icon: Building2, tile: 'from-cyan-500 to-sky-500', ring: 'hover:ring-cyan-200' },
};

export const CATEGORY_FALLBACK = { icon: ShoppingBag, tile: 'from-gray-500 to-gray-600', ring: 'hover:ring-gray-200' };

export default function CategoriesGrid() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-14" aria-labelledby="categories-heading">
      <div className="flex items-end justify-between gap-4 mb-8">
        <div>
          <h2 id="categories-heading" className="text-3xl font-bold text-gray-900">Browse by category</h2>
          <p className="mt-1 text-gray-600">Start with what you need</p>
        </div>
        <Link href="/categories" className="hidden sm:inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800">
          All categories <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {CATEGORIES.map((category) => {
          const style = CATEGORY_STYLE[category.slug] ?? CATEGORY_FALLBACK;
          const Icon = style.icon;
          return (
            <li key={category.slug}>
              <Link
                href={`/categories/${category.slug}`}
                className={`group flex h-full flex-col items-center rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-gray-100 transition hover:-translate-y-1 hover:shadow-lg hover:ring-4 ${style.ring}`}
              >
                <span className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${style.tile} text-white shadow-md transition group-hover:scale-110`}>
                  <Icon className="h-8 w-8" aria-hidden="true" />
                </span>
                <span className="mt-4 font-semibold text-gray-900">{category.name}</span>
                <span className="mt-1 text-xs text-gray-500 line-clamp-2">{category.description}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
