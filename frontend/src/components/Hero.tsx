'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, CirclePlus, MessageCircle, ShieldCheck, MapPin } from 'lucide-react';
import { CATEGORIES } from '@/lib/site';

const POPULAR = ['iPhone', 'Sofa', 'Bicycle', 'PlayStation', 'Dining table', 'Laptop'];
const DEFAULT_TEXT = {
  title: 'Buy and sell anything',
  highlight: 'near you in the UAE',
  subtitle: 'Phones, furniture, cars, property and more from people in your area. Chat with the seller, meet, and close the deal.',
};

// Text can be changed from the admin panel (Homepage); the defaults match the original design.
export default function Hero({ content }: { content?: { title?: string; highlight?: string; subtitle?: string; popular?: string[] } }) {
  const text = { ...DEFAULT_TEXT, ...Object.fromEntries(Object.entries(content ?? {}).filter(([, v]) => typeof v === 'string' && v)) };
  const popular = content?.popular?.length ? content.popular : POPULAR;
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const q = query.trim();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    const qs = params.toString();
    router.push(qs ? `/listings?${qs}` : '/listings');
  };

  return (
    <section className="relative overflow-hidden bg-linear-to-br from-blue-700 via-indigo-700 to-violet-800 text-white">
      {/* Decorative dot grid and soft light */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20"
        style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.35) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
      />
      <div aria-hidden="true" className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-fuchsia-400/30 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-cyan-400/25 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 pt-14 pb-16 md:pt-20 md:pb-24">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-sm">
          <MapPin className="h-4 w-4" aria-hidden="true" /> Across all seven emirates
        </p>
        <h1 className="mt-5 max-w-3xl text-4xl md:text-6xl font-extrabold leading-tight md:leading-none tracking-tight">
          {text.title}
          {text.highlight && (
            <span className="block bg-linear-to-r from-amber-200 via-pink-200 to-cyan-200 bg-clip-text text-transparent">
              {text.highlight}
            </span>
          )}
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-blue-100">
          {text.subtitle}
        </p>

        <form
          onSubmit={handleSearch}
          role="search"
          className="mt-8 flex flex-col sm:flex-row gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-indigo-950/30 max-w-3xl"
        >
          <label htmlFor="hero-search" className="sr-only">Search listings</label>
          <div className="flex flex-1 items-center gap-2 px-3">
            <Search className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
            <input
              id="hero-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What are you looking for?"
              maxLength={100}
              className="w-full py-3 text-gray-900 placeholder:text-gray-400 outline-hidden"
            />
          </div>
          <label htmlFor="hero-category" className="sr-only">Category</label>
          <select
            id="hero-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-gray-700 sm:w-44"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-linear-to-r from-blue-600 to-violet-600 px-6 py-3 font-semibold text-white hover:from-blue-700 hover:to-violet-700"
          >
            Search
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-blue-100">Popular:</span>
          {popular.map((term) => (
            <Link
              key={term}
              href={`/listings?q=${encodeURIComponent(term)}`}
              className="rounded-full bg-white/15 px-3 py-1 font-medium hover:bg-white/25"
            >
              {term}
            </Link>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/sell"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 font-bold text-gray-900 shadow-lg hover:bg-amber-300"
          >
            <CirclePlus className="h-5 w-5" aria-hidden="true" /> Post an ad
          </Link>
          <Link
            href="/listings"
            className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-6 py-3 font-semibold hover:bg-white/10"
          >
            Browse all listings
          </Link>
        </div>

        <ul className="mt-10 grid gap-3 sm:grid-cols-3 max-w-3xl text-sm">
          <li className="flex items-center gap-2 text-blue-100">
            <MessageCircle className="h-5 w-5 text-cyan-200" aria-hidden="true" /> Chat with sellers in the app
          </li>
          <li className="flex items-center gap-2 text-blue-100">
            <ShieldCheck className="h-5 w-5 text-emerald-200" aria-hidden="true" /> Report listings and get them reviewed
          </li>
          <li className="flex items-center gap-2 text-blue-100">
            <MapPin className="h-5 w-5 text-pink-200" aria-hidden="true" /> Filter by emirate and area
          </li>
        </ul>
      </div>
    </section>
  );
}
