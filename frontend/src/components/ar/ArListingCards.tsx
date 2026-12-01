import Link from 'next/link';
import { AR, AR_CONDITIONS, AR_EMIRATES, priceAr, timeAgoAr } from '@/i18n/ar';
import { PackageSearch } from 'lucide-react';
import { ListingSummary, primaryImage } from '@/lib/site';
import { langAttrs } from '@/lib/text-lang';
import { CATEGORY_ART } from '@/components/ListingCards';

function ArCard({ listing, priority }: { listing: ListingSummary; priority?: boolean }) {
  const image = primaryImage(listing);
  const place = [listing.community, listing.emirate ? AR_EMIRATES[listing.emirate] ?? listing.emirate : ''].filter(Boolean).join('، ');
  const condition = listing.condition ? AR_CONDITIONS[listing.condition] : undefined;
  return (
    <Link href={`/ar/listings/${listing.id}`} className="group flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-gray-200/70 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:ring-blue-200">
      <div className="relative aspect-4/3 overflow-hidden bg-gray-100">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={listing.title} loading={priority ? 'eager' : 'lazy'} decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          (() => {
            const [Icon, bg, fg] = CATEGORY_ART[listing.category ?? ''] ?? [PackageSearch, 'from-gray-100 to-gray-50', 'text-gray-400'];
            return (
              <div className={`absolute inset-0 flex items-center justify-center bg-linear-to-br ${bg}`} aria-label={AR.noPhoto} role="img">
                <Icon className={`h-14 w-14 ${fg} opacity-70`} aria-hidden="true" />
              </div>
            );
          })()
        )}
        {condition && <span className="absolute start-2 top-2 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-gray-800">{condition}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="font-bold text-gray-900" dir="auto">{priceAr(listing)}</p>
        {/* Titles are written by sellers, mostly in English: let the browser pick the direction. */}
        <p className="line-clamp-2 text-sm text-gray-800" {...langAttrs(listing.title)}>{listing.title}</p>
        <p className="mt-auto text-xs text-gray-500">{[place, timeAgoAr(listing.publishedAt ?? listing.createdAt)].filter(Boolean).join(' · ')}</p>
      </div>
    </Link>
  );
}

export default function ArListingCards({ listings }: { listings: ListingSummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {listings.map((l, i) => <li key={l.id} className="flex"><ArCard listing={l} priority={i < 4} /></li>)}
    </ul>
  );
}
