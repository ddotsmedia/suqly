import Link from 'next/link';
import { CONDITION_LABELS, ListingSummary, findEmirate, primaryImage, timeAgo } from '@/lib/site';
import { attributeSummary, noPriceLabel, priceSuffix } from '@/lib/verticals';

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

export function ListingCard({ listing, priority = false }: { listing: ListingSummary; priority?: boolean }) {
  const image = primaryImage(listing);
  const photos = listing.images?.length ?? 0;
  const condition = listing.condition ? CONDITION_LABELS[listing.condition] : undefined;
  const posted = timeAgo(listing.publishedAt ?? listing.createdAt);
  const place = placeLabel(listing);
  const summary = attributeSummary(listing.category, listing.attributes);

  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group flex w-full flex-col rounded-xl border border-gray-200 overflow-hidden bg-white hover:shadow-lg hover:border-blue-200 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-blue-600 transition"
    >
      <div className="relative aspect-4/3 bg-gray-100">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={listing.title}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm" aria-hidden="true">
            No photo
          </div>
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
        <h3 className="mt-1 font-medium text-gray-800 line-clamp-2 group-hover:text-blue-700">{listing.title}</h3>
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
    return <p className="text-gray-600">{emptyText}</p>;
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
