import Link from 'next/link';
import { Briefcase, Building2, Car, Home, PackageSearch, ShoppingBag, Wrench, type LucideIcon } from 'lucide-react';
import { CONDITION_LABELS, ListingSummary, findEmirate, primaryImage, timeAgo } from '@/lib/site';
import { langAttrs } from '@/lib/text-lang';
import { attributeSummary, noPriceLabel, priceSuffix } from '@/lib/verticals';
import ContactButtons from './ContactButtons';

function formatPrice(listing: ListingSummary) {
  const none = noPriceLabel(listing.category, listing.price, listing.attributes);
  if (none) return none;
  return `${listing.currency || 'AED'} ${Number(listing.price).toLocaleString('en-US')}${priceSuffix(listing.category, listing.attributes)}`;
}

function placeLabel(listing: ListingSummary) {
  // Known slugs get their display name; anything else is title-cased rather than shown raw.
  const emirate = listing.emirate
    ? findEmirate(listing.emirate)?.name ??
      listing.emirate.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : '';
  return [listing.community, emirate].filter(Boolean).join(', ');
}

// Placeholder art for ads without a photo: a category colour and icon instead of grey "No photo".
export const CATEGORY_ART: Record<string, [LucideIcon, string, string]> = {
  goods: [ShoppingBag, 'from-fuchsia-100 to-pink-50', 'text-fuchsia-500'],
  property: [Home, 'from-emerald-100 to-teal-50', 'text-emerald-500'],
  motors: [Car, 'from-sky-100 to-blue-50', 'text-sky-500'],
  jobs: [Briefcase, 'from-indigo-100 to-violet-50', 'text-indigo-500'],
  services: [Wrench, 'from-amber-100 to-orange-50', 'text-amber-500'],
  businesses: [Building2, 'from-slate-200 to-slate-50', 'text-slate-500'],
};
const CATEGORY_NAME: Record<string, string> = { goods: 'Goods', property: 'Property', motors: 'Motors', jobs: 'Job', services: 'Service', businesses: 'Business' };

export function ListingCard({ listing, priority = false }: { listing: ListingSummary; priority?: boolean }) {
  const image = primaryImage(listing);
  const photos = listing.images?.length ?? 0;
  const condition = listing.condition ? CONDITION_LABELS[listing.condition] : undefined;
  const posted = timeAgo(listing.publishedAt ?? listing.createdAt);
  const place = placeLabel(listing);
  const summary = attributeSummary(listing.category, listing.attributes);
  const cat = listing.category ?? '';

  // Card frame is a div so Call / WhatsApp buttons can sit under the ad link (no buttons inside a link).
  const contact = Boolean(listing.user?.showPhoneContact && listing.user?.phoneVerified) && listing.status === 'active';
  return (
    <div className="group flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-gray-200/70 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:ring-blue-200">
    <Link
      href={`/listings/${listing.id}`}
      className="flex flex-1 flex-col focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-blue-600"
    >
      <div className="relative aspect-4/3 overflow-hidden bg-gray-100">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={listing.title}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          (() => {
            const [Icon, bg, fg] = CATEGORY_ART[cat] ?? [PackageSearch, 'from-gray-100 to-gray-50', 'text-gray-400'];
            return (
              <div className={`absolute inset-0 flex items-center justify-center bg-linear-to-br ${bg}`} aria-hidden="true">
                <Icon className={`h-14 w-14 ${fg} opacity-70 transition-transform duration-500 group-hover:scale-110`} />
              </div>
            );
          })()
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/35 to-transparent opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
        {CATEGORY_NAME[cat] && (
          <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-gray-700 shadow-xs backdrop-blur">{CATEGORY_NAME[cat]}</span>
        )}
        {condition && (
          <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-gray-800 shadow-xs">
            {condition}
          </span>
        )}
        {listing.status === 'reserved' && (
          <span className="absolute right-2 top-2 rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-xs">Reserved</span>
        )}
        {photos > 1 && (
          <span className="absolute right-2 bottom-2 rounded-md bg-black/60 px-1.5 py-0.5 text-xs font-medium text-white">
            {photos} photos
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className={`text-lg font-bold ${formatPrice(listing) === 'Free' ? 'text-emerald-600' : 'text-gray-900'}`}>{formatPrice(listing)}</p>
        {listing.previousPrice && Number(listing.price) > 0 && listing.previousPrice > Number(listing.price) && (
          <p className="text-sm">
            <span className="text-gray-500 line-through">AED {listing.previousPrice.toLocaleString('en-US')}</span>{' '}
            <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-xs font-bold text-rose-600">-{Math.round((1 - Number(listing.price) / listing.previousPrice) * 100)}%</span>
          </p>
        )}
        <h3 className="mt-1 font-medium text-gray-800 line-clamp-2 group-hover:text-blue-700" {...langAttrs(listing.title)}>{listing.title}</h3>
        {summary && <p className="mt-1 text-sm text-gray-600">{summary}</p>}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2 text-xs text-gray-500">
          <span className="truncate">{place}</span>
          {posted && <span className="shrink-0">{posted}</span>}
        </div>
        {listing.category === 'jobs' && listing.user?.employerVerified ? (
          <p className="mt-2 text-xs font-medium text-emerald-700">✓ Verified employer</p>
        ) : listing.user?.phoneVerified && (
          <p className="mt-2 text-xs font-medium text-green-700">✓ Phone-verified seller</p>
        )}
      </div>
    </Link>
    {contact && (
      <div className="px-4 pb-4">
        <ContactButtons listingId={listing.id} />
      </div>
    )}
    </div>
  );
}

// Grid used by browse, category, emirate, community and seller pages.
export default function ListingCards({
  listings,
  emptyText = 'No listings yet. Check back soon.',
}: {
  listings: ListingSummary[];
  emptyText?: string;
}) {
  if (listings.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl bg-white px-6 py-14 text-center ring-1 ring-gray-100">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-sky-100 to-indigo-100 text-indigo-500"><PackageSearch className="h-8 w-8" aria-hidden="true" /></span>
        <p className="mt-4 max-w-md text-gray-600">{emptyText}</p>
        <Link href="/sell/new" className="mt-5 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95">Post an ad</Link>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {listings.map((listing, i) => (
        <li key={listing.id} className="flex">
          <ListingCard listing={listing} priority={i < 4} />
        </li>
      ))}
    </ul>
  );
}
