import { attributeRows, attributeSummary, bedroomsLabel, compactAttributes, makeFromSlug, makeSlug, noPriceLabel, priceSuffix } from '@/lib/verticals';

describe('verticals', () => {
  it('builds make slugs both ways', () => {
    expect(makeSlug('Mercedes-Benz')).toBe('mercedes-benz');
    expect(makeSlug('Land Rover')).toBe('land-rover');
    expect(makeFromSlug('land-rover')).toBe('Land Rover');
    expect(makeFromSlug('other')).toBeUndefined();
    expect(makeFromSlug('nope')).toBeUndefined();
  });

  it('summarises cars and property for cards', () => {
    expect(attributeSummary('motors', { year: 2019, mileage: 85000, transmission: 'automatic' })).toBe('2019 · 85,000 km · Automatic');
    expect(attributeSummary('property', { bedrooms: 0, sizeSqft: 450, furnished: true })).toBe('Studio · 450 sqft · Furnished');
    expect(attributeSummary('goods', { year: 2019 })).toBeUndefined();
    expect(attributeSummary('motors', {})).toBeUndefined();
  });

  it('lists key details in a fixed order with readable values', () => {
    expect(attributeRows('motors', { fuel: 'hybrid', make: 'Toyota', year: 2021 })).toEqual([
      { label: 'Make', value: 'Toyota' },
      { label: 'Year', value: '2021' },
      { label: 'Fuel', value: 'Hybrid' },
    ]);
    expect(attributeRows('property', { purpose: 'rent', bedrooms: 2, furnished: false })).toEqual([
      { label: 'Purpose', value: 'For rent' },
      { label: 'Bedrooms', value: '2 beds' },
      { label: 'Furnished', value: 'No' },
      { label: 'Rent', value: 'Per year' },
    ]);
    expect(attributeRows('property', { purpose: 'rent', rentPeriod: 'monthly', advertiserType: 'agent', permitNumber: '7123', brn: '4455' })).toEqual([
      { label: 'Purpose', value: 'For rent' },
      { label: 'Rent', value: 'Per month' },
      { label: 'Listed by', value: 'Agent' },
      { label: 'Permit number', value: '7123' },
      { label: 'Broker number (BRN)', value: '4455' },
    ]);
  });

  it('labels bedrooms and rent prices', () => {
    expect(bedroomsLabel(1)).toBe('1 bed');
    expect(bedroomsLabel('')).toBeUndefined();
    expect(priceSuffix('property', { purpose: 'rent' })).toBe(' / year');
    expect(priceSuffix('property', { purpose: 'rent', rentPeriod: 'monthly' })).toBe(' / month');
    expect(priceSuffix('property', { purpose: 'sale' })).toBe('');
  });

  it('drops empty values before saving', () => {
    expect(compactAttributes({ make: 'Kia', model: '', year: undefined, furnished: false })).toEqual({ make: 'Kia', furnished: false });
  });
});

describe('services', () => {
  it('shows the rate unit and quote label', () => {
    expect(priceSuffix('services', { priceUnit: 'hour' })).toBe(' / hour');
    expect(priceSuffix('services', { priceUnit: 'fixed' })).toBe('');
    expect(noPriceLabel('services', 0, { priceUnit: 'quote' })).toBe('Price on quote');
    expect(noPriceLabel('services', 0, {})).toBe('Free');
    expect(attributeSummary('services', { serviceType: 'ac_repair', licensed: true, sameDay: true })).toBe('AC repair & service · Licensed · Same day');
  });

  it('shows the goods brand or item type that belongs to the sub-category', () => {
    expect(attributeRows('goods', { itemType: 'samsung' }, 'mobile-phones')).toEqual([{ label: 'Brand', value: 'Samsung' }]);
    expect(attributeRows('goods', { itemType: 'sofas' }, 'furniture')).toEqual([{ label: 'Type', value: 'Sofas & couches' }]);
    expect(attributeRows('goods', { itemType: 'sofas' }, 'mobile-phones')).toEqual([]);
  });
});
