import type { MetadataRoute } from 'next';
import { absoluteUrl, CATEGORIES, COMMUNITIES, EMIRATES, fetchAllListings } from '@/lib/site';
import { CAR_MAKES, JOB_SECTORS, SERVICE_TYPES, makeSlug } from '@/lib/verticals';
import { ARTICLES } from '@/lib/blog';
import { BODY_SLUGS, PROPERTY_AREA_PARAMS } from '@/lib/seo-keywords';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    ...['/listings', '/listings/map', '/categories', '/emirates', '/sell', '/faq', '/help', '/safety', '/about', '/contact'].map((path) => ({
      url: absoluteUrl(path),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];

  // Motors and property landing pages: the hubs, one page per car make, rent and sale.
  const verticalPages: MetadataRoute.Sitemap = [
    '/motors',
    ...CAR_MAKES.filter((m) => m !== 'Other').map((m) => `/motors/${makeSlug(m)}`),
    '/property',
    '/property/rent',
    '/property/sale',
    '/jobs',
    '/companies',
    '/jobs/salaries',
    '/jobs/guides',
    '/services',
    '/deals',
    '/tools',
    '/sold',
    '/tools/car-value',
    '/tools/rent-vs-buy',
    '/free',
    '/leaving',
    '/jobs/walk-ins',
    '/property/rooms',
    '/wanted',
    ...EMIRATES.map((e) => `/jobs/${e.slug}`),
    ...Object.keys(JOB_SECTORS).filter((k) => k !== 'other').map((k) => `/jobs/${k}`),
    ...EMIRATES.map((e) => `/services/${e.slug}`),
    ...Object.keys(SERVICE_TYPES).filter((k) => k !== 'other').map((k) => `/services/${k}`),
    '/stores',
    '/price-guide',
    '/price-guide/motors',
    '/price-guide/property',
    '/price-guide/property?purpose=sale',
  ].map((path) => ({ url: absoluteUrl(path), lastModified: now, changeFrequency: 'daily' as const, priority: 0.8 }));

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.map((c) => ({
    url: absoluteUrl(`/categories/${c.slug}`),
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const emiratePages: MetadataRoute.Sitemap = EMIRATES.map((e) => ({
    url: absoluteUrl(`/emirates/${e.slug}`),
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const emirateCategoryPages: MetadataRoute.Sitemap = EMIRATES.flatMap((e) =>
    CATEGORIES.map((c) => ({
      url: absoluteUrl(`/emirates/${e.slug}/${c.slug}`),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  );

  const listings = await fetchAllListings();

  // Only areas that have listings, to match the noindex rule on community pages.
  const communityPages: MetadataRoute.Sitemap = COMMUNITIES.filter((c) =>
    listings.some((l) => l.emirate === c.emirate && l.community === c.name),
  ).map((c) => ({
    url: absoluteUrl(`/communities/${c.slug}`),
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  const listingPages: MetadataRoute.Sitemap = listings.map((l) => ({
    url: absoluteUrl(`/listings/${l.id}`),
    lastModified: l.updatedAt ? new Date(l.updatedAt) : now,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  const landingPages: MetadataRoute.Sitemap = [
    ...PROPERTY_AREA_PARAMS.map(({ purpose, emirate }) => `/property/${purpose}/${emirate}`),
    ...BODY_SLUGS.map((t) => `/motors/body/${t}`),
  ].map((path) => ({ url: absoluteUrl(path), lastModified: now, changeFrequency: 'daily' as const, priority: 0.8 }));

  const blogPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/blog'), lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    ...ARTICLES.map((a) => ({
      url: absoluteUrl(`/blog/${a.slug}`),
      lastModified: new Date(a.updated ?? a.published),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];

  // Arabic versions, each paired with its English page through hreflang alternates.
  const arabicPages: MetadataRoute.Sitemap = ['/', ...CATEGORIES.map((c) => `/categories/${c.slug}`), ...EMIRATES.map((e) => `/emirates/${e.slug}`)].map((en) => {
    const ar = en === '/' ? '/ar' : `/ar${en}`;
    return {
      url: absoluteUrl(ar),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: en === '/' ? 0.9 : 0.7,
      alternates: { languages: { en: absoluteUrl(en), ar: absoluteUrl(ar) } },
    };
  });

  return [
    ...staticPages,
    ...arabicPages,
    ...landingPages,
    ...blogPages,
    ...verticalPages,
    ...categoryPages,
    ...emiratePages,
    ...emirateCategoryPages,
    ...communityPages,
    ...listingPages,
  ];
}
