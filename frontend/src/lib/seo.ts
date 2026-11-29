import { absoluteUrl, findCategory, findEmirate } from './site';

// Keywords used across every page. Google ignores the meta keywords tag, so these
// mainly guide our own copy; titles and descriptions carry the search value.
export const BASE_KEYWORDS = [
  'UAE marketplace',
  'buy and sell UAE',
  'classifieds UAE',
  'free classifieds Dubai',
  'Dubai classifieds',
  'Abu Dhabi classifieds',
  'Sharjah classifieds',
  'used items UAE',
  'sell items UAE',
  'verified local listings UAE',
  'online marketplace Dubai',
  'second hand UAE',
  'post free ads UAE',
  'buy and sell online UAE',
  'Suqly',
];

export function keywordsFor(...extra: string[]): string[] {
  return Array.from(new Set([...extra, ...BASE_KEYWORDS]));
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

// Serializes structured data for a <script type="application/ld+json"> tag.
// JSON.stringify alone lets a listing title such as "</script><script>…" close the tag
// and run as HTML, so characters that can end or confuse the script block are escaped.
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const CONDITION_SCHEMA: Record<string, string> = {
  new: 'https://schema.org/NewCondition',
  'like-new': 'https://schema.org/UsedCondition',
  used: 'https://schema.org/UsedCondition',
  'for-parts': 'https://schema.org/DamagedCondition',
};

interface ListingForSchema {
  title: string;
  emirate?: string | null;
  attributes?: Record<string, unknown> | null;
  createdAt?: string | null;
  publishedAt?: string | null;
  expiresAt?: string | null;
  description?: string | null;
  price?: number | string | null;
  currency?: string;
  status?: string;
  condition?: string;
  category?: string;
  user?: { displayName?: string | null } | null;
  images?: { fullUrl?: string; imageUrl?: string; thumbnailUrl?: string }[];
}

// Full-size photo URLs, in gallery order, without duplicates.
export function listingImageUrls(listing: ListingForSchema): string[] {
  const urls = (listing.images ?? [])
    .map((i) => i.fullUrl || i.imageUrl || i.thumbnailUrl)
    .filter((u): u is string => Boolean(u));
  return Array.from(new Set(urls));
}

// schema.org Product for a listing page. Returns null without a price, because Google
// requires an Offer price for product rich results.
export function productJsonLd(listing: ListingForSchema, path: string) {
  if (listing.price === null || listing.price === undefined || listing.price === '') return null;
  const images = listingImageUrls(listing);
  const url = absoluteUrl(path);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: listing.title,
    ...(listing.description ? { description: listing.description.slice(0, 5000) } : {}),
    ...(images.length ? { image: images } : {}),
    ...(listing.category ? { category: findCategory(listing.category)?.name ?? listing.category } : {}),
    url,
    offers: {
      '@type': 'Offer',
      price: String(listing.price),
      priceCurrency: listing.currency || 'AED',
      availability: listing.status === 'sold' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      ...(listing.condition && CONDITION_SCHEMA[listing.condition]
        ? { itemCondition: CONDITION_SCHEMA[listing.condition] }
        : {}),
      ...(listing.user?.displayName ? { seller: { '@type': 'Person', name: listing.user.displayName } } : {}),
      url,
    },
  };
}

const EMPLOYMENT_TYPE: Record<string, string> = {
  full_time: 'FULL_TIME', part_time: 'PART_TIME', contract: 'CONTRACTOR', temporary: 'TEMPORARY', internship: 'INTERN', freelance: 'CONTRACTOR',
};

// schema.org JobPosting for a live job ad, so Google can show it in its job search.
// Returns null for ads that are not live: Google asks for expired jobs to be removed.
export function jobPostingJsonLd(listing: ListingForSchema, path: string) {
  if (listing.category !== 'jobs' || listing.status !== 'active' || !listing.description) return null;
  const a = (listing.attributes ?? {}) as Record<string, unknown>;
  const emirate = listing.emirate ? findEmirate(listing.emirate)?.name ?? listing.emirate : undefined;
  const salary = Number(listing.price);
  const salaryMax = Number(a.salaryMax);
  const company = typeof a.company === 'string' && a.company.trim() ? a.company.trim() : listing.user?.displayName || 'Private employer';
  const remote = a.workMode === 'remote';
  const employmentType = typeof a.jobType === 'string' ? EMPLOYMENT_TYPE[a.jobType] : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: listing.title,
    description: listing.description.slice(0, 5000).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!).replace(/\n/g, '<br>'),
    datePosted: listing.publishedAt || listing.createdAt || undefined,
    ...(listing.expiresAt ? { validThrough: listing.expiresAt } : {}),
    ...(employmentType ? { employmentType } : {}),
    hiringOrganization: { '@type': 'Organization', name: company },
    jobLocation: {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', ...(emirate ? { addressLocality: emirate, addressRegion: emirate } : {}), addressCountry: 'AE' },
    },
    ...(remote ? { jobLocationType: 'TELECOMMUTE', applicantLocationRequirements: { '@type': 'Country', name: 'United Arab Emirates' } } : {}),
    ...(salary > 0
      ? {
          baseSalary: {
            '@type': 'MonetaryAmount',
            currency: listing.currency || 'AED',
            value: {
              '@type': 'QuantitativeValue',
              ...(salaryMax > salary ? { minValue: salary, maxValue: salaryMax } : { value: salary }),
              unitText: 'MONTH',
            },
          },
        }
      : {}),
    directApply: true,
    url: absoluteUrl(path),
  };
}
