import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHero from '@/components/PageHero';
import { CATEGORY_FALLBACK, CATEGORY_STYLE } from '@/components/CategoriesGrid';
import { subcategoriesFor } from '@/lib/subcategories';
import { LayoutGrid } from 'lucide-react';
import { absoluteUrl, CATEGORIES } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'All Categories',
  keywords: keywordsFor(...PAGE_KEYWORDS['/categories']),
  description: 'Browse every listing category on Suqly: goods, property, motors, jobs, services and businesses across the UAE.',
  alternates: { canonical: absoluteUrl('/categories') },
};

export default function CategoriesPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="All categories" subtitle="Choose a category to browse listings across the UAE." icon={LayoutGrid} crumbs={[{ name: 'Home', href: '/' }, { name: 'Categories' }]} />
      <section className="max-w-6xl mx-auto px-4 py-10">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((category) => {
            const style = CATEGORY_STYLE[category.slug] ?? CATEGORY_FALLBACK;
            const subs = subcategoriesFor(category.slug).slice(0, 4);
            return (
              <li key={category.slug}>
                <div className={`group h-full overflow-hidden rounded-3xl bg-white shadow-xs ring-1 ring-gray-100 transition hover:-translate-y-1 hover:shadow-xl ${style.ring}`}>
                  <Link href={`/categories/${category.slug}`} className={`relative flex items-center gap-4 overflow-hidden bg-linear-to-br ${style.tile} p-6 text-white`}>
                    <style.icon className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 text-white/15" aria-hidden="true" />
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30"><style.icon className="h-7 w-7" aria-hidden="true" /></span>
                    <span><span className="block text-2xl font-bold">{category.name}</span><span className="text-sm text-white/85">{category.description}</span></span>
                  </Link>
                  {subs.length > 0 && (
                    <ul className="flex flex-wrap gap-2 p-5">
                      {subs.map((sc) => (
                        <li key={sc.slug}><Link href={`/categories/${category.slug}?sub=${sc.slug}`} className="inline-block rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200">{sc.name}</Link></li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <Footer />
    </main>
  );
}
