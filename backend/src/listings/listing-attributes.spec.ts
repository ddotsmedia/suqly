import { attributeFilterClauses, CURRENT_YEAR, sanitizeAttributes } from './listing-attributes';

describe('sanitizeAttributes', () => {
  it('keeps valid motors details and normalises them', () => {
    expect(
      sanitizeAttributes('motors', {
        make: '  Toyota ', model: 'Land  Cruiser', year: '2019', mileage: '85,000',
        transmission: 'Automatic', fuel: 'petrol', bodyType: 'suv',
      }),
    ).toEqual({ make: 'Toyota', model: 'Land Cruiser', year: 2019, mileage: 85000, transmission: 'automatic', fuel: 'petrol', bodyType: 'suv' });
  });

  it('drops unknown keys, wrong types and out-of-range values', () => {
    expect(
      sanitizeAttributes('motors', {
        make: { $ne: 1 }, year: 1800, mileage: -5, transmission: 'cvt', isAdmin: true, __proto__: { x: 1 },
      }),
    ).toEqual({});
    expect(sanitizeAttributes('motors', { year: CURRENT_YEAR + 2 })).toEqual({});
    expect(sanitizeAttributes('motors', { year: 2019.5 })).toEqual({});
  });

  it('keeps property details', () => {
    expect(
      sanitizeAttributes('property', { purpose: 'rent', propertyType: 'apartment', bedrooms: 0, bathrooms: '2', sizeSqft: 750, furnished: 'yes' }),
    ).toEqual({ purpose: 'rent', propertyType: 'apartment', bedrooms: 0, bathrooms: 2, sizeSqft: 750, furnished: true });
  });

  it('keeps rent period, advertiser and permit details, and drops bad values (SQ-004)', () => {
    expect(
      sanitizeAttributes('property', { rentPeriod: 'monthly', advertiserType: 'agent', permitNumber: '  71234  567 ', brn: 'BRN 4455' }),
    ).toEqual({ rentPeriod: 'monthly', advertiserType: 'agent', permitNumber: '71234 567', brn: 'BRN 4455' });
    expect(sanitizeAttributes('property', { rentPeriod: 'weekly', advertiserType: 'broker', permitNumber: 'x'.repeat(60) })).toEqual({ permitNumber: 'x'.repeat(40) });
  });

  it('stores nothing for categories without details, or for bad input', () => {
    expect(sanitizeAttributes('goods', { make: 'Toyota' })).toEqual({});
    expect(sanitizeAttributes(undefined, { make: 'Toyota' })).toEqual({});
    expect(sanitizeAttributes('motors', 'Toyota')).toEqual({});
    expect(sanitizeAttributes('motors', ['Toyota'])).toEqual({});
  });
});

describe('attributeFilterClauses', () => {
  const sql = (f: Record<string, unknown>) => attributeFilterClauses(f);

  it('builds bound, case-insensitive make and escaped model filters', () => {
    const [make, model] = sql({ make: 'toyota', model: '50%_off' });
    expect(make).toEqual({ sql: "LOWER(listing.attributes->>'make') = LOWER(:attrMake)", params: { attrMake: 'toyota' } });
    expect(model.params).toEqual({ attrModel: '%50\\%\\_off%' });
  });

  it('casts numbers safely and ignores invalid numbers', () => {
    const clauses = sql({ yearMin: '2015', yearMax: 'abc', mileageMax: '100000' });
    expect(clauses).toHaveLength(2);
    expect(clauses[0].sql).toContain("~ '^[0-9]+$'");
    expect(clauses[0].params).toEqual({ attrYearMin: 2015 });
    expect(clauses[1].params).toEqual({ attrMileageMax: 100000 });
  });

  it('only accepts known enum values', () => {
    expect(sql({ transmission: 'manual', fuel: "petrol' OR 1=1 --", purpose: 'RENT' })).toEqual([
      { sql: "listing.attributes->>'transmission' = :attrTransmission", params: { attrTransmission: 'manual' } },
      { sql: "listing.attributes->>'purpose' = :attrPurpose", params: { attrPurpose: 'rent' } },
    ]);
  });

  it('treats 5 bedrooms as 5 or more, and studio as 0', () => {
    expect(sql({ bedrooms: '5' })[0].sql).toContain('>= :attrBedrooms');
    expect(sql({ bedrooms: '0' })[0]).toMatchObject({ params: { attrBedrooms: 0 } });
    expect(sql({ bedrooms: '0' })[0].sql).toContain('= :attrBedrooms');
  });

  it('filters furnished only on true/false and ignores everything else', () => {
    expect(sql({ furnished: 'true' })).toHaveLength(1);
    expect(sql({ furnished: 'maybe' })).toHaveLength(0);
    expect(sql({})).toEqual([]);
  });
});

describe('jobs attributes', () => {
  it('keeps job fields and drops junk', () => {
    expect(
      sanitizeAttributes('jobs', { company: '  Acme  LLC ', sector: 'IT', jobType: 'full_time', workMode: 'hybrid', experience: 'mid', salaryMax: '9,000', visa: 'yes', make: 'Toyota' }),
    ).toEqual({ company: 'Acme LLC', sector: 'it', jobType: 'full_time', workMode: 'hybrid', experience: 'mid', salaryMax: 9000, visa: true });
  });
  it('filters by job type, salary floor and visa with bound values', () => {
    const c = attributeFilterClauses({ jobType: 'part_time', salaryFrom: '5000', visa: 'true', experience: 'boss' });
    expect(c.map((x) => x.sql).join(' ')).toMatch(/jobType.*salaryMax.*visa/s);
    expect(c.find((x) => x.params.attrSalaryFrom)?.params).toEqual({ attrSalaryFrom: 5000 });
    expect(c).toHaveLength(3); // unknown experience level ignored
  });
});

describe('services attributes', () => {
  it('keeps service fields and drops junk', () => {
    expect(
      sanitizeAttributes('services', { serviceType: 'Movers', priceUnit: 'hour', areas: ' All  Dubai ', licensed: 'yes', sameDay: true, visa: true }),
    ).toEqual({ serviceType: 'movers', priceUnit: 'hour', areas: 'All Dubai', licensed: true, sameDay: true });
  });
  it('filters by service type, licence and same day', () => {
    const c = attributeFilterClauses({ serviceType: 'cleaning', licensed: 'true', sameDay: 'true' });
    expect(c).toHaveLength(3);
    expect(c[0].params).toEqual({ attrServiceType: 'cleaning' });
    expect(attributeFilterClauses({ serviceType: 'spying' })).toEqual([]);
  });
});

describe('job walk-ins and nationals', () => {
  it('keeps walk-in details only when walk-in is on, with a valid date', () => {
    expect(sanitizeAttributes('jobs', { walkIn: true, walkInDate: '2026-12-03', walkInTime: '9am–1pm', walkInPlace: 'Al Quoz office', nationals: 'yes' })).toEqual({
      walkIn: true, walkInDate: '2026-12-03', walkInTime: '9am–1pm', walkInPlace: 'Al Quoz office', nationals: true,
    });
    expect(sanitizeAttributes('jobs', { walkIn: true, walkInDate: '3rd Dec' })).toEqual({ walkIn: true });
    expect(sanitizeAttributes('jobs', { walkIn: false, walkInDate: '2026-12-03', walkInPlace: 'x' })).toEqual({ walkIn: false });
  });

  it('filters walk-ins and nationals without user input in the SQL', () => {
    const sql = attributeFilterClauses({ walkIn: 'true', nationals: 'true', verifiedEmployer: 'true' }).map((c) => c.sql).join(' ');
    expect(sql).toContain("attributes->>'walkIn' = 'true'");
    expect(sql).toContain("attributes->>'nationals' = 'true'");
    expect(sql).toContain('employer_verified = true');
  });
});
