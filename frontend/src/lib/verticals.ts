import { goodsTypeName, itemTypeName } from './goods-taxonomy';
// Motors and property details shared by the sell form, listing pages, cards and filters.
// Keys and allowed values match backend/src/listings/listing-attributes.ts.

export const CURRENT_YEAR = new Date().getFullYear();

export const CAR_MAKES = [
  'Toyota', 'Nissan', 'Lexus', 'Mercedes-Benz', 'BMW', 'Honda', 'Hyundai', 'Kia', 'Mitsubishi', 'Ford',
  'Chevrolet', 'Land Rover', 'Audi', 'Volkswagen', 'Porsche', 'Mazda', 'Jeep', 'GMC', 'Infiniti', 'Tesla',
  'Dodge', 'Range Rover', 'Suzuki', 'Peugeot', 'Renault', 'MG', 'Geely', 'Chery', 'Jetour', 'Other',
];

// Popular models in the UAE per make, for the model picker. "Other" lets sellers type any model.
export const CAR_MODELS: Record<string, string[]> = {
  Toyota: ['Land Cruiser', 'Land Cruiser Prado', 'Camry', 'Corolla', 'Yaris', 'RAV4', 'Hilux', 'Fortuner', 'Rush', 'Avalon', 'Highlander', 'Sequoia', 'Tundra', '4Runner', 'FJ Cruiser', 'Hiace', 'Innova', 'Raize', 'Veloz', 'C-HR', 'Crown', 'GR86', 'Supra', 'Granvia', 'Coaster'],
  Nissan: ['Patrol', 'Patrol Safari', 'Sunny', 'Altima', 'Maxima', 'X-Trail', 'Kicks', 'Pathfinder', 'Armada', 'Navara', 'Juke', 'Sentra', 'Murano', 'Urvan', 'GT-R', 'Z', 'Magnite'],
  Lexus: ['LX', 'GX', 'RX', 'NX', 'UX', 'ES', 'IS', 'LS', 'LC', 'RC', 'TX', 'LM'],
  'Mercedes-Benz': ['A-Class', 'C-Class', 'E-Class', 'S-Class', 'CLA', 'CLS', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'G-Class', 'AMG GT', 'SL', 'V-Class', 'Sprinter', 'Maybach', 'EQS', 'EQE'],
  BMW: ['1 Series', '2 Series', '3 Series', '4 Series', '5 Series', '7 Series', '8 Series', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'XM', 'M2', 'M3', 'M4', 'M5', 'M8', 'Z4', 'i4', 'i7', 'iX'],
  Honda: ['Accord', 'Civic', 'City', 'CR-V', 'HR-V', 'Pilot', 'Odyssey', 'ZR-V', 'Jazz'],
  Hyundai: ['Elantra', 'Accent', 'Sonata', 'Tucson', 'Santa Fe', 'Creta', 'Kona', 'Palisade', 'Venue', 'Azera', 'Staria', 'H-1', 'i10', 'Ioniq 5', 'Ioniq 6'],
  Kia: ['Sportage', 'Sorento', 'Seltos', 'Telluride', 'Carnival', 'Cerato', 'K5', 'Pegas', 'Picanto', 'Rio', 'Sonet', 'Soluto', 'EV6', 'EV9', 'Stinger'],
  Mitsubishi: ['Pajero', 'Pajero Sport', 'Montero Sport', 'Outlander', 'ASX', 'Eclipse Cross', 'Attrage', 'Mirage', 'Lancer', 'L200', 'Xpander', 'Canter'],
  Ford: ['Explorer', 'Expedition', 'Edge', 'Territory', 'Escape', 'Bronco', 'Ranger', 'F-150', 'Mustang', 'Taurus', 'Everest', 'Transit'],
  Chevrolet: ['Tahoe', 'Suburban', 'Silverado', 'Traverse', 'Captiva', 'Groove', 'Blazer', 'Equinox', 'Malibu', 'Spark', 'Camaro', 'Corvette', 'Trailblazer'],
  'Land Rover': ['Defender', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Sport', 'Range Rover Velar', 'Range Rover Evoque'],
  Audi: ['A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q2', 'Q3', 'Q5', 'Q7', 'Q8', 'RS3', 'RS6', 'RS7', 'RS Q8', 'R8', 'e-tron', 'Q8 e-tron', 'e-tron GT'],
  Volkswagen: ['Golf', 'Jetta', 'Passat', 'Tiguan', 'Touareg', 'Teramont', 'T-Roc', 'Polo', 'ID.4', 'Arteon'],
  Porsche: ['911', 'Cayenne', 'Cayenne Coupe', 'Macan', 'Panamera', 'Taycan', '718 Cayman', '718 Boxster'],
  Mazda: ['CX-3', 'CX-30', 'CX-5', 'CX-60', 'CX-9', 'CX-90', 'Mazda3', 'Mazda6', 'MX-5', 'BT-50'],
  Jeep: ['Wrangler', 'Grand Cherokee', 'Grand Cherokee L', 'Cherokee', 'Compass', 'Renegade', 'Gladiator', 'Grand Wagoneer'],
  GMC: ['Yukon', 'Yukon XL', 'Sierra', 'Acadia', 'Terrain', 'Hummer EV', 'Savana'],
  Infiniti: ['QX50', 'QX55', 'QX60', 'QX80', 'Q50', 'Q60', 'Q70'],
  Tesla: ['Model 3', 'Model Y', 'Model S', 'Model X', 'Cybertruck'],
  Dodge: ['Charger', 'Challenger', 'Durango', 'Ram 1500', 'Ram 2500', 'Hornet'],
  'Range Rover': ['Range Rover', 'Range Rover Sport', 'Range Rover Velar', 'Range Rover Evoque'],
  Suzuki: ['Swift', 'Dzire', 'Ciaz', 'Baleno', 'Vitara', 'Grand Vitara', 'Jimny', 'Ertiga', 'XL7', 'Fronx', 'Celerio', 'APV'],
  Peugeot: ['208', '2008', '3008', '408', '508', '5008', 'Partner', 'Expert', 'Landtrek'],
  Renault: ['Duster', 'Koleos', 'Megane', 'Symbol', 'Captur', 'Arkana', 'Dokker'],
  MG: ['MG5', 'MG6', 'MG GT', 'ZS', 'HS', 'RX5', 'RX8', 'One', 'MG4', 'Cyberster'],
  Geely: ['Coolray', 'Okavango', 'Tugella', 'Monjaro', 'Emgrand', 'Azkarra', 'Geometry C'],
  Chery: ['Tiggo 2', 'Tiggo 4', 'Tiggo 7', 'Tiggo 8', 'Arrizo 5', 'Arrizo 6', 'Arrizo 8'],
  Jetour: ['X70', 'X70 Plus', 'X90 Plus', 'Dashing', 'T2'],
};

export const OTHER_MODEL = '__other__';

// Model years newest first, back to 1970.
export const CAR_YEARS = Array.from({ length: CURRENT_YEAR + 2 - 1970 }, (_, i) => CURRENT_YEAR + 1 - i);

export const TRANSMISSIONS = { automatic: 'Automatic', manual: 'Manual' } as const;
export const FUELS = { petrol: 'Petrol', diesel: 'Diesel', hybrid: 'Hybrid', electric: 'Electric' } as const;
export const BODY_TYPES = {
  sedan: 'Sedan', suv: 'SUV', hatchback: 'Hatchback', coupe: 'Coupe', pickup: 'Pickup', van: 'Van', convertible: 'Convertible', other: 'Other',
} as const;

export const PURPOSES = { rent: 'For rent', sale: 'For sale' } as const;
export const RENT_PERIODS = { yearly: 'Per year', monthly: 'Per month' } as const;
export const ADVERTISER_TYPES = { owner: 'Owner', agent: 'Agent', developer: 'Developer' } as const;
export const PROPERTY_TYPES = {
  apartment: 'Apartment', villa: 'Villa', townhouse: 'Townhouse', penthouse: 'Penthouse', office: 'Office', shop: 'Shop', land: 'Land', room: 'Private room', bed_space: 'Bed space', partition: 'Partition', other: 'Other',
} as const;
export const SHARED_PROPERTY_TYPES = ['room', 'bed_space', 'partition'];
export const TENANT_TYPES = { male: 'Men', female: 'Women', family: 'Family', couple: 'Couple', any: 'Anyone' } as const;
export const FOOD_PREFERENCES = { any: 'Any food', vegetarian: 'Vegetarian kitchen' } as const;
export const JOB_TYPES = {
  full_time: 'Full time', part_time: 'Part time', contract: 'Contract', temporary: 'Temporary', internship: 'Internship', freelance: 'Freelance',
} as const;
export const WORK_MODES = { onsite: 'On site', remote: 'Remote', hybrid: 'Hybrid' } as const;
export const EXPERIENCE_LEVELS = {
  entry: 'No experience', junior: '1–2 years', mid: '3–5 years', senior: '6–10 years', lead: '10+ years',
} as const;
export const JOB_SECTORS = {
  sales: 'Sales', admin: 'Admin & office', accounting: 'Accounting & finance', it: 'IT & software', engineering: 'Engineering',
  construction: 'Construction', hospitality: 'Hotels & restaurants', retail: 'Retail', driving: 'Driving & delivery',
  healthcare: 'Healthcare', education: 'Teaching', marketing: 'Marketing & media', security: 'Security', cleaning: 'Cleaning & housekeeping',
  beauty: 'Beauty & salon', logistics: 'Logistics & warehouse', other: 'Other',
} as const;
export const SERVICE_TYPES = {
  movers: 'Movers & packers', cleaning: 'Cleaning', ac_repair: 'AC repair & service', handyman: 'Handyman',
  plumbing: 'Plumbing', electrical: 'Electrician', painting: 'Painting', pest_control: 'Pest control', carpentry: 'Carpentry',
  tutoring: 'Tutoring & lessons', beauty: 'Beauty at home', car_service: 'Car service & wash', it_repair: 'Phone & computer repair',
  events: 'Events & photography', pets: 'Pet care', domestic: 'Maids & nannies', pro_services: 'PRO & visa services',
  consultancy: 'Business & consultancy', health: 'Health & wellbeing', web: 'Web & app development', other: 'Other services',
} as const;
export const PRICE_UNITS = { fixed: 'Fixed price', hour: 'Per hour', visit: 'Per visit', day: 'Per day', quote: 'On quote' } as const;
const UNIT_SUFFIX: Record<string, string> = { hour: ' / hour', visit: ' / visit', day: ' / day' };

export const SALARY_FLOORS = [2000, 3000, 5000, 8000, 12000, 20000];
export const aed = (n: unknown) => `AED ${Number(n).toLocaleString('en-US')}`;

// "AED 4,000 – 6,000 / month" from the ad's price and the optional top of the range.
export function salaryLabel(price: unknown, a: Attributes | undefined): string | undefined {
  const from = Number(price);
  const to = Number(a?.salaryMax);
  if (from > 0 && to > from) return `AED ${from.toLocaleString('en-US')} – ${to.toLocaleString('en-US')} / month`;
  if (from > 0) return `${aed(from)} / month`;
  if (to > 0) return `Up to ${aed(to)} / month`;
  return undefined;
}

export const BEDROOM_OPTIONS = [
  { value: '0', label: 'Studio' },
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
  { value: '5', label: '5+' },
];

export type Attributes = Record<string, string | number | boolean | undefined>;

export function makeSlug(make: string): string {
  return make.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function makeFromSlug(slug: string): string | undefined {
  return CAR_MAKES.find((m) => makeSlug(m) === slug && m !== 'Other');
}

const num = (v: unknown) => (typeof v === 'number' ? v : Number(v));

export function bedroomsLabel(v: unknown): string | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = num(v);
  if (!Number.isFinite(n)) return undefined;
  return n === 0 ? 'Studio' : `${n} bed${n === 1 ? '' : 's'}`;
}

// "Wed 3 Dec" for a walk-in date stored as YYYY-MM-DD (read as a calendar day, not a time).
export function walkInDay(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// One short line for cards, e.g. "2019 · 85,000 km · Automatic" or "2 beds · 1,100 sqft · Furnished".
export function attributeSummary(category: string | undefined, a: Attributes | undefined): string | undefined {
  if (!a) return undefined;
  const parts: string[] = [];
  if (category === 'motors') {
    if (a.year) parts.push(String(a.year));
    if (a.mileage !== undefined && a.mileage !== '') parts.push(`${num(a.mileage).toLocaleString('en-US')} km`);
    if (a.transmission) parts.push(TRANSMISSIONS[a.transmission as keyof typeof TRANSMISSIONS] ?? String(a.transmission));
  } else if (category === 'property') {
    const beds = bedroomsLabel(a.bedrooms);
    if (beds) parts.push(beds);
    if (a.sizeSqft) parts.push(`${num(a.sizeSqft).toLocaleString('en-US')} sqft`);
    if (a.furnished === true) parts.push('Furnished');
  } else if (category === 'jobs') {
    if (a.jobType) parts.push(JOB_TYPES[a.jobType as keyof typeof JOB_TYPES] ?? String(a.jobType));
    if (a.workMode && a.workMode !== 'onsite') parts.push(WORK_MODES[a.workMode as keyof typeof WORK_MODES]);
    if (a.visa === true) parts.push('Visa provided');
    if (a.walkIn === true) parts.push(a.walkInDate ? `Walk-in ${walkInDay(String(a.walkInDate))}` : 'Walk-in');
    if (a.nationals === true) parts.push('UAE nationals');
  } else if (category === 'services') {
    if (a.serviceType) parts.push(SERVICE_TYPES[a.serviceType as keyof typeof SERVICE_TYPES] ?? String(a.serviceType));
    if (a.licensed === true) parts.push('Licensed');
    if (a.sameDay === true) parts.push('Same day');
  }
  return parts.length ? parts.join(' · ') : undefined;
}

// Label/value rows for the listing page "Key details" panel.
export function attributeRows(category: string | undefined, a: Attributes | undefined, subcategory?: string | null): { label: string; value: string }[] {
  if (!a) return [];
  const rows: { label: string; value: string }[] = [];
  const add = (label: string, value: string | undefined) => value && rows.push({ label, value });
  if (category === 'goods') {
    add(subcategory === 'mobile-phones' || subcategory === 'tablets' ? 'Brand' : 'Type', goodsTypeName(subcategory, a.itemType));
  } else if (category === 'motors') {
    add(subcategory === 'number-plates' ? 'Emirate' : 'Type', itemTypeName('motors', subcategory, a.itemType));
    add('Make', a.make ? String(a.make) : undefined);
    add('Model', a.model ? String(a.model) : undefined);
    add('Year', a.year ? String(a.year) : undefined);
    add('Mileage', a.mileage !== undefined && a.mileage !== '' ? `${num(a.mileage).toLocaleString('en-US')} km` : undefined);
    add('Transmission', a.transmission ? TRANSMISSIONS[a.transmission as keyof typeof TRANSMISSIONS] : undefined);
    add('Fuel', a.fuel ? FUELS[a.fuel as keyof typeof FUELS] : undefined);
    add('Body type', a.bodyType ? BODY_TYPES[a.bodyType as keyof typeof BODY_TYPES] : undefined);
  } else if (category === 'property') {
    add('Purpose', a.purpose ? PURPOSES[a.purpose as keyof typeof PURPOSES] : undefined);
    add('Type', a.propertyType ? PROPERTY_TYPES[a.propertyType as keyof typeof PROPERTY_TYPES] : undefined);
    add('Bedrooms', bedroomsLabel(a.bedrooms));
    add('Bathrooms', a.bathrooms !== undefined && a.bathrooms !== '' ? String(a.bathrooms) : undefined);
    add('Size', a.sizeSqft ? `${num(a.sizeSqft).toLocaleString('en-US')} sqft` : undefined);
    add('Furnished', a.furnished === true ? 'Yes' : a.furnished === false ? 'No' : undefined);
    if (a.purpose === 'rent') add('Rent', a.rentPeriod === 'monthly' ? 'Per month' : 'Per year');
    add('Listed by', a.advertiserType ? ADVERTISER_TYPES[a.advertiserType as keyof typeof ADVERTISER_TYPES] : undefined);
    add('Suitable for', a.tenant ? TENANT_TYPES[a.tenant as keyof typeof TENANT_TYPES] : undefined);
    add('Kitchen', a.food ? FOOD_PREFERENCES[a.food as keyof typeof FOOD_PREFERENCES] : undefined);
    add('Nearest metro', a.metro ? String(a.metro) : undefined);
    add('Bills included', a.billsIncluded === true ? 'Yes' : undefined);
    add('Permit number', a.permitNumber ? String(a.permitNumber) : undefined);
    add('Broker number (BRN)', a.brn ? String(a.brn) : undefined);
  } else if (category === 'jobs') {
    add('Company', a.company ? String(a.company) : undefined);
    add('Sector', a.sector ? JOB_SECTORS[a.sector as keyof typeof JOB_SECTORS] : undefined);
    add('Job type', a.jobType ? JOB_TYPES[a.jobType as keyof typeof JOB_TYPES] : undefined);
    add('Work', a.workMode ? WORK_MODES[a.workMode as keyof typeof WORK_MODES] : undefined);
    add('Experience', a.experience ? EXPERIENCE_LEVELS[a.experience as keyof typeof EXPERIENCE_LEVELS] : undefined);
    add('Salary up to', a.salaryMax ? `${aed(a.salaryMax)} / month` : undefined);
    add('Visa', a.visa === true ? 'Provided by employer' : a.visa === false ? 'Not provided' : undefined);
    add('Candidates', a.nationals === true ? 'UAE nationals preferred' : undefined);
    add('Walk-in interview', a.walkIn === true ? [a.walkInDate && walkInDay(String(a.walkInDate)), a.walkInTime, a.walkInPlace].filter(Boolean).join(' · ') || 'Yes' : undefined);
  } else if (category === 'services') {
    add('Service', a.serviceType ? SERVICE_TYPES[a.serviceType as keyof typeof SERVICE_TYPES] : undefined);
    add('Pricing', a.priceUnit ? PRICE_UNITS[a.priceUnit as keyof typeof PRICE_UNITS] : undefined);
    add('Areas covered', a.areas ? String(a.areas) : undefined);
    add('Trade licence', a.licensed === true ? 'Licensed business' : a.licensed === false ? 'Individual' : undefined);
    add('Same-day service', a.sameDay === true ? 'Available' : undefined);
  }
  return rows;
}

// Drops empty values so the API receives only what the seller filled in.
export function compactAttributes(a: Attributes): Attributes {
  return Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined && v !== ''));
}

// Text for an ad with no price: 0 means free for goods and services, "on request" otherwise.
export function noPriceLabel(category: string | undefined, price: unknown, a?: Attributes): string | undefined {
  if (category === 'services' && a?.priceUnit === 'quote' && !(Number(price) > 0)) return 'Price on quote';
  if (price === null || price === undefined || price === '') return category === 'jobs' ? 'Salary on request' : 'Price on request';
  if (Number(price) > 0) return undefined;
  if (category === 'goods' || category === 'services') return 'Free';
  return category === 'jobs' ? 'Salary on request' : 'Price on request';
}

// "/month" style suffix for rental prices.
export function priceSuffix(category: string | undefined, a: Attributes | undefined): string {
  if (category === 'jobs') return ' / month';
  if (category === 'services') return UNIT_SUFFIX[String(a?.priceUnit)] ?? '';
  if (category === 'property' && a?.purpose === 'rent') return a?.rentPeriod === 'monthly' ? ' / month' : ' / year';
  return '';
}
