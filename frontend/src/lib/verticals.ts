// Motors and property details shared by the sell form, listing pages, cards and filters.
// Keys and allowed values match backend/src/listings/listing-attributes.ts.

export const CURRENT_YEAR = new Date().getFullYear();

export const CAR_MAKES = [
  'Toyota', 'Nissan', 'Lexus', 'Mercedes-Benz', 'BMW', 'Honda', 'Hyundai', 'Kia', 'Mitsubishi', 'Ford',
  'Chevrolet', 'Land Rover', 'Audi', 'Volkswagen', 'Porsche', 'Mazda', 'Jeep', 'GMC', 'Infiniti', 'Tesla',
  'Dodge', 'Range Rover', 'Suzuki', 'Peugeot', 'Renault', 'MG', 'Geely', 'Chery', 'Jetour', 'Other',
];

export const TRANSMISSIONS = { automatic: 'Automatic', manual: 'Manual' } as const;
export const FUELS = { petrol: 'Petrol', diesel: 'Diesel', hybrid: 'Hybrid', electric: 'Electric' } as const;
export const BODY_TYPES = {
  sedan: 'Sedan', suv: 'SUV', hatchback: 'Hatchback', coupe: 'Coupe', pickup: 'Pickup', van: 'Van', convertible: 'Convertible', other: 'Other',
} as const;

export const PURPOSES = { rent: 'For rent', sale: 'For sale' } as const;
export const PROPERTY_TYPES = {
  apartment: 'Apartment', villa: 'Villa', townhouse: 'Townhouse', penthouse: 'Penthouse', office: 'Office', shop: 'Shop', land: 'Land', other: 'Other',
} as const;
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
  }
  return parts.length ? parts.join(' · ') : undefined;
}

// Label/value rows for the listing page "Key details" panel.
export function attributeRows(category: string | undefined, a: Attributes | undefined): { label: string; value: string }[] {
  if (!a) return [];
  const rows: { label: string; value: string }[] = [];
  const add = (label: string, value: string | undefined) => value && rows.push({ label, value });
  if (category === 'motors') {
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
  }
  return rows;
}

// Drops empty values so the API receives only what the seller filled in.
export function compactAttributes(a: Attributes): Attributes {
  return Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined && v !== ''));
}

// "/month" style suffix for rental prices.
export function priceSuffix(category: string | undefined, a: Attributes | undefined): string {
  return category === 'property' && a?.purpose === 'rent' ? ' / year' : '';
}
