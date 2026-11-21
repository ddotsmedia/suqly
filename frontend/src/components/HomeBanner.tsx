import Link from 'next/link';
import { Megaphone } from 'lucide-react';
import type { HomepageSettings } from '@/lib/homepage';

const TONES = {
  info: 'bg-indigo-600 text-white',
  promo: 'bg-linear-to-r from-amber-400 to-pink-500 text-gray-900',
  warning: 'bg-amber-100 text-amber-900',
};

// Announcement strip set from the admin panel (Homepage). Hidden when switched off.
export default function HomeBanner({ banner }: { banner?: HomepageSettings['banner'] }) {
  if (!banner?.enabled || !banner.text) return null;
  const external = banner.href.startsWith('https://');
  return (
    <div className={`${TONES[banner.tone] ?? TONES.info} px-4 py-2.5 text-center text-sm font-medium`}>
      <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
        {banner.text}
        {banner.href && banner.linkText && (
          external ? (
            <a href={banner.href} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">{banner.linkText}</a>
          ) : (
            <Link href={banner.href} className="font-bold underline underline-offset-2">{banner.linkText}</Link>
          )
        )}
      </span>
    </div>
  );
}
