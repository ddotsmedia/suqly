// Search phrases people in the UAE actually type, by category, emirate and vertical.
// Used for page titles, descriptions, H1s, landing pages and the "Popular searches" links.
// Phrasing follows how the big UAE portals title their pages ("used cars for sale in Dubai",
// "apartments for rent in Dubai"), which mirrors search intent.
import { EMIRATES, findEmirate } from '@/lib/site';
import { BODY_TYPES, makeSlug } from '@/lib/verticals';

export interface CategorySeo {
  /** Page heading/title for a place, e.g. "Used cars for sale in Dubai". */
  headline: (where: string) => string;
  description: (where: string) => string;
  keywords: (where: string) => string[];
}

export const CATEGORY_SEO: Record<string, CategorySeo> = {
  goods: {
    headline: (w) => `Used items for sale in ${w}`,
    description: (w) => `Buy and sell second-hand phones, electronics, furniture, appliances and more in ${w}. Free ads, local sellers, chat safely on Suqly.`,
    keywords: (w) => [
      `used items for sale ${w}`, `second hand items ${w}`, `used furniture ${w}`, `used mobile phones ${w}`,
      `second hand electronics ${w}`, `used appliances ${w}`, `sell used items ${w}`, `buy second hand ${w}`,
    ],
  },
  motors: {
    headline: (w) => `Used cars for sale in ${w}`,
    description: (w) => `Find used and new cars for sale in ${w}: Toyota, Nissan, Lexus and more. Filter by make, year, mileage and price, and sell your car for free.`,
    keywords: (w) => [
      `used cars for sale ${w}`, `cars for sale ${w}`, `second hand cars ${w}`, `cheap cars for sale ${w}`,
      `buy used car ${w}`, `sell my car ${w}`, `SUV for sale ${w}`, `GCC spec cars ${w}`,
    ],
  },
  property: {
    headline: (w) => `Property for rent and sale in ${w}`,
    description: (w) => `Apartments, villas and studios for rent and for sale in ${w}. Filter by bedrooms, type and price, and compare typical rents.`,
    keywords: (w) => [
      `apartments for rent ${w}`, `flats for rent ${w}`, `villas for rent ${w}`, `studio for rent ${w}`,
      `property for sale ${w}`, `apartments for sale ${w}`, `rooms for rent ${w}`, `real estate ${w}`,
    ],
  },
  jobs: {
    headline: (w) => `Jobs in ${w}`,
    description: (w) => `Latest job vacancies in ${w} from local employers and recruiters. Apply directly and find full-time and part-time work on Suqly.`,
    keywords: (w) => [`jobs in ${w}`, `job vacancies ${w}`, `hiring ${w}`, `part time jobs ${w}`, `walk in interview ${w}`, `careers ${w}`],
  },
  services: {
    headline: (w) => `Local services in ${w}`,
    description: (w) => `Find movers, cleaners, maintenance, tutors and other local services in ${w}. Compare providers and message them on Suqly.`,
    keywords: (w) => [`services ${w}`, `movers and packers ${w}`, `cleaning services ${w}`, `home maintenance ${w}`, `handyman ${w}`, `tutors ${w}`],
  },
  businesses: {
    headline: (w) => `Businesses for sale in ${w}`,
    description: (w) => `Businesses, shops, restaurants and trading licences for sale or partnership in ${w}. Browse opportunities on Suqly.`,
    keywords: (w) => [`business for sale ${w}`, `shop for sale ${w}`, `restaurant for sale ${w}`, `cafeteria for sale ${w}`, `trading license for sale ${w}`, `business partnership ${w}`],
  },
};

const FALLBACK: CategorySeo = {
  headline: (w) => `Classifieds in ${w}`,
  description: (w) => `Buy and sell in ${w} on Suqly.`,
  keywords: (w) => [`classifieds ${w}`],
};

export const categorySeo = (slug: string): CategorySeo => CATEGORY_SEO[slug] ?? FALLBACK;

// Property landing pages: /property/[purpose]/[emirate]
export function propertyAreaSeo(purpose: 'rent' | 'sale', emirateSlug: string) {
  const e = findEmirate(emirateSlug);
  if (!e) return null;
  const w = e.name;
  return purpose === 'rent'
    ? {
        title: `Apartments & villas for rent in ${w}`,
        description: `Flats, studios, villas and townhouses for rent in ${w}, with yearly rent shown up front. Filter by bedrooms, furnishing and price.`,
        keywords: [`apartments for rent in ${w}`, `flat for rent ${w}`, `villa for rent ${w}`, `studio for rent ${w}`, `1 bedroom apartment for rent ${w}`, `furnished apartment ${w}`, `rent in ${w}`],
      }
    : {
        title: `Apartments & villas for sale in ${w}`,
        description: `Apartments, villas, townhouses and land for sale in ${w}. Filter by bedrooms, type and price, and check typical prices in the price guide.`,
        keywords: [`property for sale in ${w}`, `apartments for sale ${w}`, `villa for sale ${w}`, `buy apartment ${w}`, `townhouse for sale ${w}`, `land for sale ${w}`],
      };
}

// Car body-type landing pages: /motors/body/[type]
export const BODY_SEO: Record<string, { plural: string; extra: string[] }> = {
  suv: { plural: 'SUVs', extra: ['4x4 for sale UAE', 'family car UAE', '7 seater cars UAE'] },
  sedan: { plural: 'Sedans', extra: ['saloon cars UAE', 'economy cars UAE'] },
  hatchback: { plural: 'Hatchbacks', extra: ['small cars for sale UAE', 'cheap cars UAE'] },
  coupe: { plural: 'Coupes', extra: ['sports cars for sale UAE', '2 door cars UAE'] },
  pickup: { plural: 'Pickup trucks', extra: ['pickup for sale Dubai', 'double cabin pickup UAE'] },
  van: { plural: 'Vans', extra: ['van for sale Dubai', 'bus for sale UAE', 'delivery van UAE'] },
  convertible: { plural: 'Convertibles', extra: ['cabriolet for sale UAE', 'soft top cars UAE'] },
};

export const BODY_SLUGS = Object.keys(BODY_SEO).filter((k) => k in BODY_TYPES);

export function bodySeo(type: string) {
  const b = BODY_SEO[type];
  if (!b) return null;
  return {
    title: `${b.plural} for sale in the UAE: used & new`,
    heading: `${b.plural} for sale`,
    description: `Browse used and new ${b.plural.toLowerCase()} for sale in Dubai, Abu Dhabi, Sharjah and across the UAE. Filter by make, year, mileage and price.`,
    keywords: [`${b.plural.toLowerCase()} for sale UAE`, `used ${b.plural.toLowerCase()} Dubai`, `${b.plural.toLowerCase()} for sale Abu Dhabi`, ...b.extra],
  };
}

// Site-wide internal links to the highest-intent landing pages. Linking them from every
// page helps search engines find and rank them, and helps people jump straight in.
export const POPULAR_SEARCHES: { label: string; href: string }[] = [
  { label: 'Used cars in Dubai', href: '/emirates/dubai/motors' },
  { label: 'Used cars in Abu Dhabi', href: '/emirates/abudhabi/motors' },
  { label: 'Used cars in Sharjah', href: '/emirates/sharjah/motors' },
  { label: 'SUVs for sale', href: '/motors/body/suv' },
  { label: 'Toyota for sale', href: `/motors/${makeSlug('Toyota')}` },
  { label: 'Nissan for sale', href: `/motors/${makeSlug('Nissan')}` },
  { label: 'Apartments for rent in Dubai', href: '/property/rent/dubai' },
  { label: 'Flats for rent in Sharjah', href: '/property/rent/sharjah' },
  { label: 'Apartments for rent in Abu Dhabi', href: '/property/rent/abudhabi' },
  { label: 'Property for sale in Dubai', href: '/property/sale/dubai' },
  { label: 'Rooms for rent in Ajman', href: '/property/rent/ajman' },
  { label: 'Used furniture in Dubai', href: '/emirates/dubai/goods' },
  { label: 'Used phones in Abu Dhabi', href: '/emirates/abudhabi/goods' },
  { label: 'Jobs in Dubai', href: '/emirates/dubai/jobs' },
  { label: 'Jobs in Abu Dhabi', href: '/emirates/abudhabi/jobs' },
  { label: 'Businesses for sale in Dubai', href: '/emirates/dubai/businesses' },
  { label: 'Average rents in Dubai', href: '/price-guide/property?purpose=rent&emirate=dubai' },
  { label: 'Used car prices', href: '/price-guide/motors' },
  { label: 'Villas for rent in Dubai', href: '/property/rent/dubai/villa' },
  { label: 'Villas for rent in Abu Dhabi', href: '/property/rent/abudhabi/villa' },
  { label: 'Office for rent in Dubai', href: '/property/rent/dubai/office' },
  { label: 'Shops for rent in Sharjah', href: '/property/rent/sharjah/shop' },
  { label: 'Apartments for sale in Dubai', href: '/property/sale/dubai/apartment' },
  { label: 'Land for sale in Ajman', href: '/property/sale/ajman/land' },
  { label: 'Toyota in Dubai', href: `/motors/${makeSlug('Toyota')}/dubai` },
  { label: 'Nissan Patrol & more in Abu Dhabi', href: `/motors/${makeSlug('Nissan')}/abudhabi` },
  { label: 'Lexus in Dubai', href: `/motors/${makeSlug('Lexus')}/dubai` },
  { label: 'Used cars in Ajman', href: '/emirates/ajman/motors' },
  { label: 'Used cars in Al Ain', href: '/emirates/al_ain/motors' },
  { label: 'Apartments for rent in Dubai Marina', href: '/communities/dubai-marina' },
  { label: 'Apartments for rent in JVC', href: '/communities/jumeirah-village-circle' },
];

export const PROPERTY_AREA_PARAMS = (['rent', 'sale'] as const).flatMap((purpose) => EMIRATES.map((e) => ({ purpose, emirate: e.slug })));

// Property type × emirate landing pages: /property/[purpose]/[emirate]/[type]
export const PROPERTY_TYPE_SEO: Record<string, { plural: string; alt: string[]; purposes: ('rent' | 'sale')[] }> = {
  apartment: { plural: 'Apartments', alt: ['flats', 'studio apartments', '1 bedroom apartments', '2 bedroom apartments'], purposes: ['rent', 'sale'] },
  villa: { plural: 'Villas', alt: ['independent villas', '3 bedroom villas', 'compound villas'], purposes: ['rent', 'sale'] },
  townhouse: { plural: 'Townhouses', alt: ['town houses', '3 bedroom townhouses'], purposes: ['rent', 'sale'] },
  penthouse: { plural: 'Penthouses', alt: ['luxury penthouses', 'duplex penthouses'], purposes: ['rent', 'sale'] },
  office: { plural: 'Offices', alt: ['office space', 'commercial office', 'shared office'], purposes: ['rent', 'sale'] },
  shop: { plural: 'Shops', alt: ['retail shops', 'commercial shops', 'showrooms'], purposes: ['rent', 'sale'] },
  land: { plural: 'Land', alt: ['plots', 'residential land', 'commercial land'], purposes: ['sale'] },
};

export const PROPERTY_TYPE_AREA_PARAMS = Object.entries(PROPERTY_TYPE_SEO).flatMap(([type, t]) =>
  t.purposes.flatMap((purpose) => EMIRATES.map((e) => ({ purpose, emirate: e.slug, type }))),
);

export function propertyTypeAreaSeo(purpose: string, emirateSlug: string, type: string) {
  const t = PROPERTY_TYPE_SEO[type];
  const e = findEmirate(emirateSlug);
  if (!t || !e || (purpose !== 'rent' && purpose !== 'sale') || !t.purposes.includes(purpose)) return null;
  const w = e.name;
  const verb = purpose === 'rent' ? 'for rent' : 'for sale';
  const lower = t.plural.toLowerCase();
  return {
    title: `${t.plural} ${verb} in ${w}`,
    description:
      purpose === 'rent'
        ? `${t.plural} for rent in ${w} with yearly rent shown up front. Filter by bedrooms, furnishing and price, and compare typical rents.`
        : `${t.plural} for sale in ${w}. Filter by bedrooms, size and price, check typical prices, and contact owners and agents directly.`,
    keywords: [
      `${lower} ${verb} in ${w}`, `${lower} ${verb} ${w}`, ...t.alt.map((a) => `${a} ${verb} ${w}`),
      purpose === 'rent' ? `cheap ${lower} for rent ${w}` : `buy ${lower} ${w}`,
      purpose === 'rent' ? `${lower} for rent ${w} monthly` : `${lower} prices ${w}`,
    ],
  };
}

// Car make × emirate landing pages: /motors/[make]/[emirate]
export function makeAreaSeo(make: string, emirateSlug: string) {
  const e = findEmirate(emirateSlug);
  if (!e) return null;
  const w = e.name;
  return {
    title: `${make} for sale in ${w}: used & new`,
    description: `Used and new ${make} cars for sale in ${w}. Filter by model, year, mileage and price, check fair prices, and message sellers.`,
    keywords: [`${make} for sale in ${w}`, `used ${make} ${w}`, `second hand ${make} ${w}`, `${make} price ${w}`, `cheap ${make} for sale ${w}`, `${make} cars ${w}`],
  };
}

// Dubai community pages: /communities/[slug]
export function communitySeo(name: string) {
  return {
    title: `${name}: apartments for rent & sale`,
    description: `Apartments and villas for rent and sale in ${name}, Dubai, plus used cars, furniture and more from people nearby. Buy, sell and rent locally.`,
    keywords: [`apartments for rent in ${name}`, `flat for rent ${name}`, `studio for rent ${name}`, `property for sale ${name}`, `${name} rent`, `${name} classifieds`, `used furniture ${name}`],
  };
}

// Keywords for hub and information pages, keyed by route.
export const PAGE_KEYWORDS: Record<string, string[]> = {
  '/about': ['about Suqly', 'UAE online marketplace', 'local classifieds UAE', 'buy and sell platform Dubai'],
  '/categories': ['classifieds categories UAE', 'cars property jobs UAE', 'second hand items categories', 'browse ads UAE'],
  '/communities': ['Dubai areas', 'Dubai neighbourhoods', 'Dubai communities rent', 'best areas to live in Dubai', 'Dubai Marina', 'JVC', 'Business Bay', 'Downtown Dubai'],
  '/emirates': ['classifieds by emirate', 'Dubai classifieds', 'Abu Dhabi classifieds', 'Sharjah classifieds', 'Ajman classifieds', 'Ras Al Khaimah classifieds', 'Al Ain classifieds', 'Fujairah classifieds'],
  '/faq': ['how to post ad UAE', 'free ads FAQ', 'Suqly help', 'how to sell online UAE'],
  '/help': ['Suqly help center', 'post free ad help', 'account help', 'seller help UAE'],
  '/how-it-works': ['how to sell online UAE', 'post free classified ad', 'how to buy safely online UAE', 'sell items fast Dubai'],
  '/pricing': ['featured ads UAE', 'promote ad Dubai', 'seller plans', 'boost listing', 'business account classifieds'],
  '/safety': ['avoid scams UAE', 'online scam Dubai', 'safe buying tips', 'classifieds safety', 'fake buyer scam UAE'],
  '/prohibited-items': ['prohibited items UAE', 'banned items for sale UAE', 'what can I sell online UAE'],
  '/community-guidelines': ['classifieds rules UAE', 'posting guidelines', 'community guidelines Suqly'],
  '/contact': ['contact Suqly', 'Suqly support', 'Suqly WhatsApp', 'customer support classifieds UAE'],
  '/careers': ['jobs at Suqly', 'tech jobs Dubai', 'startup jobs UAE'],
  '/press': ['Suqly press', 'Suqly news', 'UAE marketplace news'],
  '/terms': ['Suqly terms of use'],
  '/privacy': ['Suqly privacy policy', 'data protection UAE'],
  '/cookies': ['Suqly cookie policy'],
  '/refunds': ['Suqly refund policy', 'dispute resolution classifieds'],
  '/disclaimer': ['Suqly disclaimer'],
  '/accessibility': ['Suqly accessibility'],
};
