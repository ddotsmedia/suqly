import Link from 'next/link';
import { CirclePlus, Tag } from 'lucide-react';

export default function HomeSellCta() {
  return (
    <section className="max-w-7xl mx-auto px-4 pb-16">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 p-8 md:p-12">
        <Tag aria-hidden="true" className="absolute -right-6 -bottom-8 h-48 w-48 rotate-12 text-white/20" />
        <div className="relative max-w-xl">
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900">Have something to sell?</h2>
          <p className="mt-2 text-lg text-gray-900/80">
            Turn the things you no longer use into cash. Post an ad in a few minutes and chat with buyers near you.
          </p>
          <Link
            href="/sell"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gray-900 px-6 py-3 font-bold text-white hover:bg-gray-800"
          >
            <CirclePlus className="h-5 w-5" aria-hidden="true" /> Post an ad
          </Link>
        </div>
      </div>
    </section>
  );
}
