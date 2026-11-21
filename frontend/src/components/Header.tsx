'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { arabicPathFor } from '@/i18n/ar';
import { CirclePlus, Menu, Search, UserRound, X } from 'lucide-react';
import { CATEGORIES, EMIRATES } from '@/lib/site';

function SearchForm({ id, className = '' }: { id: string; className?: string }) {
  return (
    <form action="/listings" method="get" role="search" className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">Search listings</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
      <input
        id={id}
        name="q"
        type="search"
        maxLength={100}
        placeholder="Search listings…"
        className="w-full rounded-lg border-2 border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-hidden transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </form>
  );
}

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  // The Arabic version of this page where one exists, otherwise the Arabic home page.
  const arabicHref = arabicPathFor(usePathname() ?? '/') ?? '/ar';

  useEffect(() => {
    try {
      setSignedIn(Boolean(localStorage.getItem('auth_token')));
    } catch {
      setSignedIn(false);
    }
  }, []);

  const navLink = 'text-gray-700 hover:text-blue-600 font-medium transition';

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-soft">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center gap-4 lg:gap-6">
          <Link href="/" className="text-3xl font-bold bg-linear-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Suqly
          </Link>

          <SearchForm id="header-search" className="hidden md:block flex-1 max-w-sm" />

          <nav className="hidden lg:flex gap-7 items-center" aria-label="Main">
            <div className="relative group">
              <Link href="/categories" className={navLink}>Categories</Link>
              <div className="absolute left-0 top-full pt-3 hidden group-hover:block group-focus-within:block">
                <ul className="bg-white border border-gray-200 rounded-lg shadow-card py-2 w-56">
                  {CATEGORIES.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/categories/${c.slug}`} className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="relative group">
              <Link href="/emirates" className={navLink}>Emirates</Link>
              <div className="absolute left-0 top-full pt-3 hidden group-hover:block group-focus-within:block">
                <ul className="bg-white border border-gray-200 rounded-lg shadow-card py-2 w-56">
                  {EMIRATES.map((e) => (
                    <li key={e.slug}>
                      <Link href={`/emirates/${e.slug}`} className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600">
                        {e.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <Link href="/motors" className={navLink}>Motors</Link>
            <Link href="/property" className={navLink}>Property</Link>
            <Link href="/jobs" className={navLink}>Jobs</Link>
            <Link href="/services" className={navLink}>Services</Link>
            {/* "Categories" covers browsing on smaller desktops; keeps room for the search box. */}
            <Link href="/listings" className={`${navLink} hidden 2xl:inline`}>Browse</Link>
            <Link href="/messages" className={navLink}>Messages</Link>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link href={arabicHref} lang="ar" hrefLang="ar" className="hidden sm:inline-block rounded-lg px-2 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">
              العربية
            </Link>
            <Link
              href="/sell"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-amber-300"
            >
              <CirclePlus className="h-4 w-4" aria-hidden="true" /> Post an ad
            </Link>
            {signedIn ? (
              <Link
                href="/seller/dashboard"
                aria-label="My account"
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border-2 border-blue-600 px-3 sm:px-4 text-sm font-semibold text-blue-600 hover:bg-blue-50"
              >
                <UserRound className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">My account</span>
              </Link>
            ) : (
              <Link
                href="/auth"
                className="inline-flex h-11 items-center whitespace-nowrap rounded-lg border-2 border-blue-600 px-2.5 sm:px-4 text-xs sm:text-sm font-semibold text-blue-600 hover:bg-blue-50"
              >
                Register / Sign in
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 text-gray-700"
            >
              {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div id="mobile-menu" className="lg:hidden mt-3 border-t border-gray-100 pt-3 pb-2 space-y-3">
            <SearchForm id="mobile-search" className="md:hidden" />
            <nav className="grid grid-cols-2 gap-2" aria-label="Mobile">
              {[
                ['/listings', 'Browse'],
                ['/motors', 'Motors'],
                ['/property', 'Property'],
                ['/jobs', 'Jobs'],
                ['/services', 'Services'],
                ['/deals', 'Price drops'],
                ['/free', 'Free stuff'],
                ['/wanted', 'Wanted'],
                ['/tools', 'Free tools'],
                ['/stores', 'Stores'],
                ['/price-guide', 'Price guide'],
                ['/categories', 'Categories'],
                ['/emirates', 'Emirates'],
                ['/messages', 'Messages'],
                ['/notifications', 'Notifications'],
                ['/wishlist', 'Saved items'],
                ['/offers', 'My offers'],
                ['/recently-viewed', 'Recently viewed'],
                ['/invite', 'Invite friends'],
                ['/account', 'Account settings'],
                ['/help', 'Help'],
              ].map(([href, label]) => (
                <Link key={href} href={href} className="rounded-lg bg-gray-50 px-3 py-3 font-medium text-gray-800 hover:bg-blue-50">
                  {label}
                </Link>
              ))}
            </nav>
            <Link href={arabicHref} lang="ar" hrefLang="ar" className="block rounded-lg bg-gray-50 px-3 py-3 text-center font-semibold text-gray-800 hover:bg-blue-50">
              العربية
            </Link>
            <div className="grid grid-cols-2 gap-2 sm:hidden">
              <Link href="/sell" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-3 font-bold text-gray-900">
                <CirclePlus className="h-4 w-4" aria-hidden="true" /> Post an ad
              </Link>
              <Link
                href={signedIn ? '/seller/dashboard' : '/auth'}
                className="inline-flex items-center justify-center rounded-lg border-2 border-blue-600 px-3 py-3 font-semibold text-blue-600"
              >
                {signedIn ? 'My account' : 'Register / Sign in'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
