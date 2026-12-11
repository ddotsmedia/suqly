import Link from 'next/link';
import { SUPPORT_WHATSAPP, supportWhatsAppUrl } from '@/lib/site';
import { POPULAR_SEARCHES } from '@/lib/seo-keywords';

export default function Footer() {
  return (
    <footer className="bg-linear-to-br from-gray-900 to-gray-800 text-gray-400 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
          <div className="sm:col-span-2 lg:col-span-1">
            <h3 className="text-2xl font-bold bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
              Suqly
            </h3>
            <p className="text-sm leading-relaxed text-gray-500 mb-4">
              Your trusted marketplace for verified local listings in UAE.
            </p>
            <a
              href={supportWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            >
              <span className="block text-xs font-medium text-green-100">WhatsApp support</span>
              <span className="block whitespace-nowrap font-semibold">{SUPPORT_WHATSAPP.display}</span>
            </a>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-5 text-sm uppercase tracking-wider">Browse</h4>
            <ul className="text-sm">
              <li><Link href="/listings" className="inline-block py-2 text-gray-400 hover:text-white transition">All Listings</Link></li>
              <li><Link href="/motors" className="inline-block py-2 text-gray-400 hover:text-white transition">Motors</Link></li>
              <li><Link href="/property" className="inline-block py-2 text-gray-400 hover:text-white transition">Property</Link></li>
              <li><Link href="/services" className="inline-block py-2 text-gray-400 hover:text-white transition">Services</Link></li>
              <li><Link href="/deals" className="inline-block py-2 text-gray-400 hover:text-white transition">Deals</Link></li>
              <li><Link href="/free" className="inline-block py-2 text-gray-400 hover:text-white transition">Free Listings</Link></li>
              <li><Link href="/categories" className="inline-block py-2 text-gray-400 hover:text-white transition">Categories</Link></li>
              <li><Link href="/emirates" className="inline-block py-2 text-gray-400 hover:text-white transition">Emirates</Link></li>
              <li><Link href="/compare" className="inline-block py-2 text-gray-400 hover:text-white transition">Compare Listings</Link></li>
              <li><Link href="/communities" className="inline-block py-2 text-gray-400 hover:text-white transition">Dubai Areas</Link></li>
              <li><Link href="/stores" className="inline-block py-2 text-gray-400 hover:text-white transition">Stores &amp; Dealers</Link></li>
              <li><Link href="/listings" className="inline-block py-2 text-gray-400 hover:text-white transition">Trending Now</Link></li>
              <li><Link href="/listings" className="inline-block py-2 text-gray-400 hover:text-white transition">Sale Items</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-5 text-sm uppercase tracking-wider">Sell</h4>
            <ul className="text-sm">
              <li><Link href="/auth" className="inline-block py-2 text-gray-400 hover:text-white transition">Start Selling</Link></li>
              <li><Link href="/seller/dashboard" className="inline-block py-2 text-gray-400 hover:text-white transition">Seller Dashboard</Link></li>
              <li><Link href="/help" className="inline-block py-2 text-gray-400 hover:text-white transition">Seller Help</Link></li>
              <li><Link href="/price-guide" className="inline-block py-2 text-gray-400 hover:text-white transition">Price Guide</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-5 text-sm uppercase tracking-wider">Support</h4>
            <ul className="text-sm">
              <li><Link href="/contact" className="inline-block py-2 text-gray-400 hover:text-white transition">Contact Us</Link></li>
              <li><Link href="/faq" className="inline-block py-2 text-gray-400 hover:text-white transition">FAQ</Link></li>
              <li><Link href="/how-it-works" className="inline-block py-2 text-gray-400 hover:text-white transition">How It Works</Link></li>
              <li><Link href="/safety" className="inline-block py-2 text-gray-400 hover:text-white transition">Safety Tips</Link></li>
              <li><Link href="/community-guidelines" className="inline-block py-2 text-gray-400 hover:text-white transition">Community Guidelines</Link></li>
              <li><Link href="/prohibited-items" className="inline-block py-2 text-gray-400 hover:text-white transition">Prohibited Items</Link></li>
              <li><Link href="/privacy" className="inline-block py-2 text-gray-400 hover:text-white transition">Privacy Policy</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-5 text-sm uppercase tracking-wider">Company</h4>
            <ul className="text-sm">
              <li><Link href="/about" className="inline-block py-2 text-gray-400 hover:text-white transition">About Us</Link></li>
              <li><Link href="/blog" className="inline-block py-2 text-gray-400 hover:text-white transition">Blog</Link></li>
              <li><Link href="/careers" className="inline-block py-2 text-gray-400 hover:text-white transition">Careers</Link></li>
              <li><Link href="/press" className="inline-block py-2 text-gray-400 hover:text-white transition">Press</Link></li>
            </ul>
          </div>
        </div>

        <nav aria-label="Popular searches" className="border-t border-gray-700 py-8">
          <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Popular searches</h4>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {POPULAR_SEARCHES.map((p) => (
              <li key={p.href}><Link href={p.href} className="inline-block py-2 text-gray-400 hover:text-white transition">{p.label}</Link></li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-gray-700 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-500 mb-4 md:mb-0">
              &copy; 2026 Suqly. All rights reserved.
            </p>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-gray-500">
              <Link href="/terms" className="py-2 hover:text-white transition">Terms of Service</Link>
              <Link href="/privacy" className="py-2 hover:text-white transition">Privacy Policy</Link>
              <Link href="/cookies" className="py-2 hover:text-white transition">Cookie Policy</Link>
              <Link href="/disclaimer" className="py-2 hover:text-white transition">Disclaimer</Link>
              <Link href="/refunds" className="py-2 hover:text-white transition">Refund Policy</Link>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-700">
            <div className="flex flex-wrap gap-2 justify-center">
              <span className="bg-gray-800 text-gray-300 px-3 py-1 rounded-full text-xs">🔒 SSL Encrypted</span>
            </div>
          </div>

          {/* Developer credit */}
          <div className="mt-8 flex justify-center">
            <a
              href="https://ddotsmedia.com"
              target="_blank"
              rel="noopener"
              aria-label="Built and managed by Ddotsmedia Technologies LLC"
              className="group relative inline-flex rounded-2xl bg-linear-to-r from-blue-500 via-purple-500 to-pink-500 p-px shadow-lg shadow-purple-900/30 transition duration-300 hover:-translate-y-0.5 hover:shadow-purple-700/40"
            >
              <span className="flex items-center gap-3 rounded-2xl bg-gray-900/95 px-5 py-3 sm:px-6">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-500 to-purple-600 text-sm font-extrabold text-white shadow-inner">
                  D
                </span>
                <span className="flex flex-col text-left leading-tight">
                  <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-gray-400">Built &amp; managed by</span>
                  <span className="bg-linear-to-r from-blue-300 via-purple-300 to-pink-300 bg-clip-text text-sm font-semibold text-transparent sm:text-base">
                    Ddotsmedia Technologies LLC
                  </span>
                </span>
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-gray-500 transition group-hover:translate-x-0.5 group-hover:text-purple-300">
                  <path fillRule="evenodd" d="M5.22 14.78a.75.75 0 0 1 0-1.06l6.97-6.97H7.75a.75.75 0 0 1 0-1.5h6.25a.75.75 0 0 1 .75.75v6.25a.75.75 0 0 1-1.5 0V7.81l-6.97 6.97a.75.75 0 0 1-1.06 0Z" clipRule="evenodd" />
                </svg>
              </span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
