import { BODY_SLUGS, BODY_SEO } from './seo-keywords';
import { COMMUNITIES, EMIRATES } from './site';
import { subcategoriesFor } from './subcategories';
import { GOODS_TAXONOMY, MOTORS_TAXONOMY } from './goods-taxonomy';
import { CAR_MAKES, JOB_SECTORS, makeSlug, SERVICE_TYPES } from './verticals';

export type MegaLink = { label: string; href: string };
export type MegaSection = { title: string; links: MegaLink[]; viewAll?: string; group?: string };
export type MegaMenu = { label: string; href: string; sections: MegaSection[] };

const without = <T extends Record<string, string>>(o: T, skip = 'other') =>
  Object.entries(o).filter(([k]) => k !== skip) as [string, string][];
const POPULAR_MAKES = CAR_MAKES.filter((m) => m !== 'Other').slice(0, 24);
// Property sub-categories under Dubizzle's "For rent" and "For sale" headings.
const RENT_SUBS = ['apartments', 'villas', 'rooms', 'commercial', 'holiday-homes', 'short-term-monthly', 'short-term-daily'];
const SALE_SUBS = ['apartments', 'villas', 'new-projects', 'off-plan', 'commercial', 'land', 'multiple-units'];
const propertyLinks = (subs: string[], purpose: 'rent' | 'sale') =>
  subcategoriesFor('property')
    .filter((s) => subs.includes(s.slug))
    .map((s) => ({ label: s.name, href: `/categories/property?sub=${s.slug}&purpose=${purpose}` }));
const emirateLinks = (base: string) => EMIRATES.map((e) => ({ label: e.name, href: `${base}/${e.slug}` }));

// The header's mega menus (like Dubizzle's): a list of sections on the left, their links on the
// right. Every link goes to a page that already exists.
export const MEGA_MENUS: MegaMenu[] = [
  {
    label: 'Motors',
    href: '/motors',
    sections: [
      // Like Dubizzle: each car type lists makes, the other sub-categories list their types.
      ...MOTORS_TAXONOMY.map((m) => ({
        title: m.name,
        group: m.group,
        links: m.types.length
          ? m.types.map((t) => ({ label: t.name, href: `/categories/motors?sub=${m.slug}&type=${t.slug}` }))
          : POPULAR_MAKES.map((mk) => ({ label: mk, href: `/categories/motors?sub=${m.slug}&make=${encodeURIComponent(mk)}` })),
        viewAll: `/categories/motors?sub=${m.slug}`,
      })),
      { title: 'Cars by make', group: 'Browse', links: POPULAR_MAKES.map((m) => ({ label: m, href: `/motors/${makeSlug(m)}` })), viewAll: '/motors' },
      { title: 'Cars by body type', group: 'Browse', links: BODY_SLUGS.map((t) => ({ label: BODY_SEO[t].plural, href: `/motors/body/${t}` })), viewAll: '/motors' },
      {
        title: 'Sell my car',
        group: 'Browse',
        links: [
          { label: 'Sell your car', href: '/sell/new?category=motors' },
          { label: 'Price guide', href: '/price-guide' },
          { label: 'Sold prices', href: '/sold' },
          { label: 'Compare listings', href: '/compare' },
          { label: 'Price drops', href: '/deals' },
        ],
      },
    ],
  },
  {
    label: 'Property',
    href: '/property',
    sections: [
      { title: 'Property for rent', group: 'For rent', links: [{ label: 'All property for rent', href: '/property/rent' }, ...propertyLinks(RENT_SUBS, 'rent')], viewAll: '/property/rent' },
      { title: 'Property for sale', group: 'For sale', links: [{ label: 'All property for sale', href: '/property/sale' }, ...propertyLinks(SALE_SUBS, 'sale')], viewAll: '/property/sale' },
      { title: 'Popular areas', group: 'Explore', links: COMMUNITIES.slice(0, 22).map((c) => ({ label: c.name, href: `/communities/${c.slug}` })), viewAll: '/communities' },
      {
        title: 'Agents & landlords',
        group: 'Explore',
        links: [
          { label: 'Find agents & agencies', href: '/stores' },
          { label: 'List a property', href: '/sell/new?category=property' },
          { label: 'Area guides', href: '/communities' },
          { label: 'Bed space & rooms', href: '/property/rooms' },
          { label: 'Price guide', href: '/price-guide' },
        ],
      },
    ],
  },
  {
    label: 'Jobs',
    href: '/jobs',
    sections: [
      { title: 'Jobs by category', group: 'Job seekers', links: without(JOB_SECTORS).map(([k, v]) => ({ label: v, href: `/jobs/${k}` })), viewAll: '/jobs' },
      { title: 'Jobs by emirate', group: 'Job seekers', links: emirateLinks('/jobs'), viewAll: '/jobs' },
      {
        title: 'My job search',
        group: 'Job seekers',
        links: [
          { label: 'My job profile & CV', href: '/account/job-profile' },
          { label: 'My job applications', href: '/account/applications' },
          { label: 'Saved searches', href: '/saved-searches' },
        ],
      },
      {
        title: 'Hire with Suqly',
        group: 'Recruiters',
        links: [
          { label: 'Post a job', href: '/sell/new?category=jobs' },
          { label: 'Walk-in interviews', href: '/jobs/walk-ins' },
          { label: 'View applicants', href: '/account/applications?tab=received' },
          { label: 'How Suqly works', href: '/how-it-works' },
        ],
      },
    ],
  },
  {
    label: 'Classifieds',
    href: '/categories/goods',
    sections: [
      // One section per sub-category, grouped like Dubizzle (Mobiles & tablets, Electronics, Furniture & garden…),
      // listing its brands or item types.
      ...GOODS_TAXONOMY.filter((g) => g.types.length).map((g) => ({
        title: g.name,
        group: g.group,
        links: g.types.map((t) => ({ label: t.name, href: `/categories/goods?sub=${g.slug}&type=${t.slug}` })),
        viewAll: `/categories/goods?sub=${g.slug}`,
      })),
      {
        title: 'Deals & more',
        group: 'More',
        links: [
          { label: 'Price drops', href: '/deals' },
          { label: 'Free stuff', href: '/free' },
          { label: 'Wanted', href: '/wanted' },
          { label: 'Stores & dealers', href: '/stores' },
          { label: 'Recently sold', href: '/sold' },
        ],
      },
      { title: 'Businesses', group: 'More', links: subcategoriesFor('businesses').map((s) => ({ label: `Business ${s.name.toLowerCase()}`, href: `/categories/businesses?sub=${s.slug}` })), viewAll: '/categories/businesses' },
      { title: 'By emirate', group: 'More', links: EMIRATES.map((e) => ({ label: e.name, href: `/emirates/${e.slug}` })), viewAll: '/emirates' },
    ],
  },
  {
    label: 'Services',
    href: '/services',
    sections: [
      { title: 'Services by type', links: without(SERVICE_TYPES).map(([k, v]) => ({ label: v, href: `/services/${k}` })), viewAll: '/services' },
      { title: 'Services by emirate', links: emirateLinks('/services'), viewAll: '/services' },
      {
        title: 'Bookings',
        links: [
          { label: 'My bookings', href: '/account/bookings' },
          { label: 'Booking requests', href: '/account/bookings?tab=requests' },
          { label: 'Offer a service', href: '/sell/new?category=services' },
        ],
      },
    ],
  },
];
