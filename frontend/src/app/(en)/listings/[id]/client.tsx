'use client';

import { useEffect, useState } from 'react';
import MakeOffer from '@/components/MakeOffer';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ReviewForm } from '@/components/ReviewForm';
import { ReviewsList } from '@/components/ReviewsList';
import { SellerResponseBadge } from '@/components/SellerResponseBadge';
import { SellerRatingBadge } from '@/components/SellerRatingBadge';
import { PhoneVerifiedBadge } from '@/components/PhoneVerifiedBadge';
import { recordRecentlyViewed } from '@/lib/recent';
import { AppealForm } from '@/components/AppealForm';
import PriceHistory from '@/components/PriceHistory';
import FinanceCalculator from '@/components/FinanceCalculator';
import { financeKindFor } from '@/lib/finance';
import SimilarListings from '@/components/SimilarListings';
import { CATEGORY_FALLBACK, CATEGORY_STYLE } from '@/components/CategoriesGrid';
import { ChevronRight, MapPin } from 'lucide-react';

import ListingGallery from '@/components/ListingGallery';
import { CONDITION_LABELS, findCategory, findEmirate, timeAgo } from '@/lib/site';
import RenewAd from '@/components/RenewAd';
import ListingQuestions from '@/components/ListingQuestions';
import { attributeRows, priceSuffix, noPriceLabel } from '@/lib/verticals';
import { currentUserId } from '@/lib/messagesSocket';
import { ApplyForJob, JobApplicantsLink } from '@/components/jobs/ApplyForJob';
import { jobQuestions } from '@/lib/jobs';
import VerifiedEmployer from '@/components/jobs/VerifiedEmployer';
import JobAiPanel from '@/components/jobs/JobAiPanel';
import { BookingRequestsLink, BookService } from '@/components/bookings/BookService';
import TranslateAdButton from '@/components/TranslateAdButton';
import { langAttrs } from '@/lib/text-lang';
import ContactButtons from '@/components/ContactButtons';
import ContactStats from '@/components/ContactStats';
import ShareCard from '@/components/ShareCard';

export default function ListingDetailContent() {
  const params = useParams();
  const id = params?.id as string;
  const [listing, setListing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [reviewsKey, setReviewsKey] = useState(0);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [viewerId, setViewerId] = useState<number | null>(null);
  const [posted, setPosted] = useState(false);

  // Arriving from "Publish ad": confirm it worked and say what happens next.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('posted') === '1') {
      setPosted(true); // eslint-disable-line react-hooks/set-state-in-effect -- read once from the URL
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    setViewerId(currentUserId());
  }, []);

  useEffect(() => {
    setShareUrl(window.location.href);
  }, [id]);

  // Count one view per listing per browser session, so refreshes don't inflate the count.
  useEffect(() => {
    if (!id) return;
    const key = `viewed-listing-${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // Storage can be blocked; still count the view.
    }
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/listings/${id}/view`, { method: 'POST', keepalive: true }).catch(() => {});
  }, [id]);

  const [canNativeShare, setCanNativeShare] = useState(false);
  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  const nativeShare = async () => {
    if (!listing) return;
    try {
      await navigator.share({
        title: listing.title,
        text: `${listing.title} - AED ${listing.price}`,
        url: shareUrl,
      });
    } catch {
      // User cancelled the share sheet; nothing to do.
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/listings/${id}`);
        const data = await res.json();
        setListing(data.data);
        if (data.data) recordRecentlyViewed(data.data);
      } finally {
        setLoading(false);
      }
    };

    fetchListing();
  }, [id]);

  if (loading) return <div className="max-w-7xl mx-auto px-4 py-8">Loading...</div>;
  if (!listing) return <div className="max-w-7xl mx-auto px-4 py-8">Listing not found</div>;

  const isOwner = viewerId !== null && viewerId === listing.userId;
  const sold = listing.status === 'sold';
  const inReview = listing.status === 'pending_review';
  const reserved = listing.status === 'reserved';
  const chatHref = `/messages/${listing.userId}?listing=${listing.id}`;
  // A job ad's price is the salary, so there is nothing to make an offer on.
  const canOffer = !isOwner && !sold && !reserved && !inReview && listing.category !== 'jobs' && Number(listing.price) > 0;
  const priceText =
    noPriceLabel(listing.category, listing.price, listing.attributes)
      ?? `${listing.currency || 'AED'} ${Number(listing.price).toLocaleString('en-US')}${priceSuffix(listing.category, listing.attributes)}`;
  const details = attributeRows(listing.category, listing.attributes, listing.subcategory);
  const financeKind = financeKindFor(listing.category, listing.attributes);
  const emirateName = findEmirate(listing.emirate)?.name ?? listing.emirate;
  const memberSince = listing.user?.createdAt
    ? new Date(listing.user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : null;

  const isJob = listing.category === 'jobs';
  const isService = listing.category === 'services';
  // Jobs and services need room for a form, so on phones it sits in the page, not the bottom bar.
  const inPageAction = (isJob || isService) && !isOwner && listing.status === 'active';
  // Seller switched on Call / WhatsApp (needs a verified phone); the number is fetched only on tap.
  const sellerContact = Boolean(listing.user?.showPhoneContact && listing.user?.phoneVerified) && listing.status === 'active';
  const contactAction = isOwner ? (
    <div className="space-y-2">
      {isJob && <JobApplicantsLink listingId={listing.id} />}
      {isService && <BookingRequestsLink listingId={listing.id} />}
      <Link href={`/listings/${listing.id}/edit`} className="block w-full rounded-xl bg-gray-900 px-5 py-3 text-center font-semibold text-white hover:bg-gray-800">
        Edit your listing
      </Link>
      <RenewAd id={listing.id} status={listing.status} expiresAt={listing.expiresAt} />
      {listing.status === 'active' && (
        <Link href={`/listings/${listing.id}/flyer`} className="block w-full rounded-xl border border-gray-300 px-5 py-3 text-center font-semibold text-gray-800 hover:bg-gray-50">
          Print a flyer with QR code
        </Link>
      )}
    </div>
  ) : inReview ? (
    <p className="rounded-xl bg-gray-100 px-5 py-3 text-center font-semibold text-gray-600">Not public yet</p>
  ) : sold ? (
    <p className="rounded-xl bg-gray-100 px-5 py-3 text-center font-semibold text-gray-600">This item has been sold</p>
  ) : isService && listing.status === 'active' ? (
    <div className="space-y-2">
      <BookService listingId={listing.id} title={listing.title} />
      <Link href={chatHref} className="block w-full rounded-xl border border-gray-300 px-5 py-3 text-center font-semibold text-gray-800 hover:bg-gray-50">
        Chat with provider
      </Link>
    </div>
  ) : isJob && listing.status === 'active' ? (
    <div className="space-y-2">
      <ApplyForJob listingId={listing.id} title={listing.title} questions={jobQuestions(listing.attributes)} />
      <Link href={chatHref} className="block w-full rounded-xl border border-gray-300 px-5 py-3 text-center font-semibold text-gray-800 hover:bg-gray-50">
        Ask the employer
      </Link>
      <p className="text-xs text-gray-500">Real employers never ask you to pay a fee, open a bank account or move money. <Link href="/safety#jobs" className="font-semibold text-sky-700 hover:underline">Job safety tips</Link></p>
    </div>
  ) : (
    <Link href={chatHref} className="block w-full rounded-xl bg-blue-600 px-5 py-3 text-center font-semibold text-white hover:bg-blue-700">
      Chat with seller
    </Link>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 pt-8 pb-28 md:pb-8">
      {inReview && (
        <div role="status" className="mb-6 flex flex-col gap-3 rounded-2xl bg-sky-50 p-4 ring-1 ring-sky-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-sky-900">{isOwner ? (posted ? 'Thanks! Your ad was sent for approval' : 'Your ad is waiting for approval') : 'This ad is waiting for approval'}</p>
            <p className="text-sm text-sky-800">
              {isOwner
                ? "Suqly checks new ads before they go live, usually within a few hours. We'll notify you when it's live. Only you can see it until then."
                : "It isn't public yet."}
            </p>
          </div>
          {isOwner && (
            <div className="flex shrink-0 gap-2">
              <Link href="/seller/dashboard" className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-sky-800 ring-1 ring-sky-300 hover:bg-sky-100">My ads</Link>
              <Link href="/sell/new" className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700">Post another</Link>
            </div>
          )}
        </div>
      )}
      {posted && !inReview && (
        <div role="status" className="mb-6 flex flex-col gap-3 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-emerald-900">Your ad is live</p>
            <p className="text-sm text-emerald-800">Buyers can find it and message you now. Share it to reach more people.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href="/seller/dashboard" className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100">My ads</Link>
            <Link href="/sell/new" className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700">Post another</Link>
          </div>
        </div>
      )}
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-gray-500">
        <Link href="/" className="hover:text-gray-900 hover:underline">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href={`/categories/${listing.category}`} className="hover:text-gray-900 hover:underline">{findCategory(listing.category)?.name ?? listing.category}</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span aria-current="page" className="max-w-[16rem] truncate font-medium text-gray-700">{listing.title}</span>
      </nav>
      <div className="grid md:grid-cols-5 gap-6 lg:gap-8">
        {/* Photos */}
        <div className="md:col-span-3">
          <ListingGallery images={listing.images ?? []} title={listing.title} category={listing.category} />
          {listing.videoUrl && (
            <video
              src={listing.videoUrl}
              controls
              preload="metadata"
              playsInline
              className="mt-4 aspect-video w-full rounded-xl bg-black"
              aria-label={`Video of ${listing.title}`}
            />
          )}
        </div>

        {/* Details */}
        <div className="md:col-span-2 md:row-span-2">
          <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-gray-100 sm:p-6 md:sticky md:top-20">
          {sold && (
            <p role="status" className="mb-3 inline-block rounded-full bg-gray-900 px-3 py-1 text-sm font-semibold text-white">
              Sold
            </p>
          )}
          {reserved && (
            <div role="status" className="mb-3 rounded-xl bg-violet-50 p-3 text-sm text-violet-900 ring-1 ring-violet-200">
              <span className="mr-2 inline-block rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-bold text-white">Reserved</span>
              {isOwner ? 'Buyers can still message you to be next in line.' : 'A buyer has agreed to this. You can still message the seller to be next in line.'}
            </div>
          )}
          {(() => {
            const style = CATEGORY_STYLE[listing.category] ?? CATEGORY_FALLBACK;
            return (
              <Link href={`/categories/${listing.category}`} className={`mb-3 inline-flex items-center gap-1.5 rounded-full bg-linear-to-r ${style.tile} px-3 py-1 text-xs font-semibold text-white shadow-xs`}>
                <style.icon className="h-3.5 w-3.5" aria-hidden="true" /> {findCategory(listing.category)?.name ?? listing.category}
              </Link>
            );
          })()}
          <p className="bg-linear-to-r from-blue-700 to-indigo-600 bg-clip-text text-3xl font-extrabold text-transparent sm:text-4xl">{priceText}</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900" {...langAttrs(listing.title)}>{listing.title}</h1>
          <p className="mt-2 flex items-center gap-1 text-sm text-gray-600">
            <MapPin className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
            {[listing.community, emirateName].filter(Boolean).join(', ')}
            {(listing.publishedAt || listing.createdAt) && <> · Posted {timeAgo(listing.publishedAt ?? listing.createdAt)}</>}
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            {CONDITION_LABELS[listing.condition] && (
              <div className="rounded-xl bg-gray-50 p-3 ring-1 ring-gray-100">
                <dt className="text-gray-500">Condition</dt>
                <dd className="font-semibold text-gray-900">{CONDITION_LABELS[listing.condition]}</dd>
              </div>
            )}
            <div className="rounded-xl bg-gray-50 p-3 ring-1 ring-gray-100">
              <dt className="text-gray-500">Category</dt>
              <dd className="font-semibold text-gray-900">{findCategory(listing.category)?.name ?? listing.category}</dd>
            </div>
          </dl>

          <div id="apply" className={`mt-5 scroll-mt-24 ${inPageAction ? '' : 'hidden md:block'}`}>{contactAction}</div>
          {sellerContact && !isOwner && (
            <div className="mt-3"><ContactButtons listingId={listing.id} size="lg" /></div>
          )}
          {sellerContact && isOwner && <div className="mt-3"><ContactStats listingId={listing.id} /></div>}
          {canOffer && <MakeOffer chatHref={chatHref} price={listing.price} />}

          {listing.userId && (
            <AppealForm listingId={listing.id} ownerId={listing.userId} />
          )}

          {/* Seller */}
          <section className="mt-6 rounded-xl border border-gray-200 p-4" aria-labelledby="seller-heading">
            <h2 id="seller-heading" className="text-sm text-gray-500 mb-1">{isJob ? 'Employer' : 'Seller'}</h2>
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-gray-900">{listing.user?.displayName || 'Suqly seller'}</p>
              <SellerRatingBadge sellerId={listing.userId} />
            </div>
            {memberSince && <p className="text-sm text-gray-600">Member since {memberSince}</p>}
            <div className="mt-2">
              <SellerResponseBadge sellerId={listing.userId} />
            </div>
            {isJob && listing.user?.employerVerified && <VerifiedEmployer userId={listing.userId} />}
            {listing.user?.phoneVerified ? (
              <div className="mt-3">
                <PhoneVerifiedBadge />
                <p className="mt-1 text-xs text-gray-500">
                  This seller confirmed a phone number by SMS code. It does not confirm their identity or the item.
                </p>
              </div>
            ) : (
              <p className="mt-3 text-xs text-gray-500">This seller has not verified a phone number yet.</p>
            )}
            <Link href={`/sellers/${listing.userId}`} className="mt-3 inline-block text-sm font-semibold text-blue-700 hover:underline">
              View seller profile and other listings
            </Link>
          </section>

          <p className="mt-4 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
            Stay safe: meet in a public place, check the item before paying, and never pay a deposit to someone you have not met.{' '}
            <Link href="/safety" className="font-semibold underline">Safety tips</Link>
          </p>

          {shareUrl && (
            <div className="flex flex-wrap gap-3 mt-6 mb-6">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${listing.title} - AED ${listing.price} ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm"
              >
                Share on WhatsApp
              </a>
              <Link href={`/listings/${id}/report`} className="px-4 py-2 rounded-lg border text-sm text-red-600">
                Report listing
              </Link>
              <button
                type="button"
                onClick={copyLink}
                className="px-4 py-2 rounded-lg border text-sm"
              >
                {copied ? 'Link copied' : 'Copy link'}
              </button>
              {canNativeShare && (
                <button
                  type="button"
                  onClick={nativeShare}
                  className="px-4 py-2 rounded-lg border text-sm"
                >
                  More share options
                </button>
              )}
            </div>
          )}

          {listing.status === 'active' && (
            <div className="mb-6">
              <ShareCard
                id={listing.id}
                title={listing.title}
                price={priceText}
                place={[listing.community, emirateName].filter(Boolean).join(', ')}
                photo={listing.images?.[0]?.fullUrl || listing.images?.[0]?.imageUrl || listing.images?.[0]?.thumbnailUrl || null}
              />
            </div>
          )}

          <PriceHistory listingId={listing.id} />
          </div>
        </div>

        {details.length > 0 && (
          <div className="md:col-span-3 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:p-6">
            <h2 className="text-xl font-bold mb-4">Key details</h2>
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {details.map((d) => (
                <div key={d.label} className="rounded-2xl bg-linear-to-br from-gray-50 to-white p-4 ring-1 ring-gray-100">
                  <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{d.label}</dt>
                  <dd className="mt-1 font-semibold text-gray-900">{d.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {financeKind && Number(listing.price) > 0 && (
          <div className="md:col-span-3">
            <FinanceCalculator kind={financeKind} price={Number(listing.price)} />
          </div>
        )}

        <div className="md:col-span-3 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:p-6">
          <h2 className="text-xl font-bold mb-3">Description</h2>
          <p className="text-gray-700 whitespace-pre-line" {...langAttrs(listing.description)}>{listing.description || 'No description provided.'}</p>
          <TranslateAdButton title={listing.title} description={listing.description ?? ''} target="en" />
          {isJob && !isOwner && listing.status === 'active' && <JobAiPanel listingId={listing.id} />}
        </div>
        <ListingQuestions listingId={listing.id} live={listing.status === 'active' || listing.status === 'reserved'} />
      </div>

      {/* Sticky contact bar on phones */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 backdrop-blur-sm px-4 py-3 md:hidden">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate font-bold text-gray-900">{priceText}</p>
          <div className="w-1/2">
            {inPageAction ? (
              <a href="#apply" className="block w-full rounded-xl bg-emerald-600 px-5 py-3 text-center font-semibold text-white hover:bg-emerald-700">{isJob ? 'Apply now' : 'Book now'}</a>
            ) : (
              contactAction
            )}
          </div>
        </div>
      </div>

      <SimilarListings listingId={listing.id} category={listing.category} emirate={listing.emirate} />

      {/* Reviews Section */}
      <div className="mt-10">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100 sm:p-6">
            <ReviewsList key={reviewsKey} listingId={parseInt(id)} />
          </div>

          <div>
            <ReviewForm
              listingId={parseInt(id)}
              onSuccess={() => setReviewsKey(k => k + 1)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
