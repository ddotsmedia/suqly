import type { Metadata } from 'next';
import { absoluteUrl, API_URL, findCategory, findEmirate } from '@/lib/site';
import { breadcrumbJsonLd, jobPostingJsonLd, jsonLdHtml, keywordsFor, listingImageUrls, productJsonLd } from '@/lib/seo';
import Header from '@/components/Header';
import { bilingualAlternates } from '@/i18n/meta';
import Footer from '@/components/Footer';
import ListingDetailContent from './client';

async function loadListing(id: string) {
  try {
    const res = await fetch(`${API_URL}/listings/${id}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? json ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await loadListing(id);
  if (!listing) {
    return { title: 'Listing not found', robots: { index: false, follow: true } };
  }

  const categoryName = findCategory(listing.category)?.name ?? listing.category;
  const emirateName = listing.emirate ? findEmirate(listing.emirate)?.name ?? listing.emirate : 'UAE';
  const priceText =
    listing.price !== null && listing.price !== undefined
      ? listing.category === 'jobs'
        ? ` Salary AED ${Number(listing.price).toLocaleString('en-US')} / month.`
        : ` Price AED ${Number(listing.price).toLocaleString('en-US')}.`
      : '';
  const isJob = listing.category === 'jobs';
  const fallback = isJob
    ? `${listing.title}: job in ${emirateName}, UAE. Apply for free on Suqly.`
    : `${listing.title}: ${categoryName} for sale in ${emirateName}, UAE.${priceText} Buy and sell locally on Suqly.`;
  const description = (listing.description ? `${listing.description} ${priceText}`.trim() : fallback)
    .toString()
    .slice(0, 160);
  const images = listingImageUrls(listing).slice(0, 4);

  return {
    title: `${listing.title} in ${emirateName}`,
    description,
    keywords: keywordsFor(
      listing.title,
      isJob ? `jobs in ${emirateName}` : `${categoryName} for sale ${emirateName}`,
      `${categoryName} ${emirateName} UAE`,
    ),
    alternates: bilingualAlternates(`/listings/${id}`, 'en'),
    openGraph: {
      title: listing.title,
      description,
      url: absoluteUrl(`/listings/${id}`),
      type: 'website',
      ...(images.length ? { images: images.map((url) => ({ url, alt: listing.title })) } : {}),
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listing = await loadListing(id);

  // Jobs get JobPosting data (Google job search); other ads get Product data, only with a price.
  const product = !listing ? null : listing.category === 'jobs' ? jobPostingJsonLd(listing, `/listings/${id}`) : productJsonLd(listing, `/listings/${id}`);

  const categoryName = listing ? findCategory(listing.category)?.name ?? listing.category : null;
  const breadcrumbs = listing
    ? breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        ...(listing.category ? [{ name: categoryName!, path: `/categories/${listing.category}` }] : []),
        { name: listing.title, path: `/listings/${id}` },
      ])
    : null;

  return (
    <main className="min-h-screen bg-gray-50 pb-20 md:pb-0">
      <Header />
      {product && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(product) }}
        />
      )}
      {breadcrumbs && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbs) }}
        />
      )}
      <ListingDetailContent />
      <Footer />
    </main>
  );
}
