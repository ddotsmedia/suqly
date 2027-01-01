import { isItemType, TAXONOMIES } from './goods-taxonomy';
// Category-specific listing details (motors, property) stored in the listings.attributes jsonb
// column. Only the keys below are accepted from sellers, and only these filters are searchable,
// so the column never holds arbitrary client data and every query parameter is bound.

export const CURRENT_YEAR = new Date().getFullYear();

export const MOTORS_TRANSMISSIONS = ['automatic', 'manual'] as const;
export const MOTORS_FUELS = ['petrol', 'diesel', 'hybrid', 'electric'] as const;
export const MOTORS_BODY_TYPES = ['sedan', 'suv', 'hatchback', 'coupe', 'pickup', 'van', 'convertible', 'other'] as const;
export const PROPERTY_PURPOSES = ['rent', 'sale'] as const;
// Rent is quoted per year unless the seller says monthly (audit SQ-004).
export const RENT_PERIODS = ['yearly', 'monthly'] as const;
// Who is advertising. Agents and developers can add their broker number (BRN).
export const ADVERTISER_TYPES = ['owner', 'agent', 'developer'] as const;
export const PROPERTY_TYPES = ['apartment', 'villa', 'townhouse', 'penthouse', 'office', 'shop', 'land', 'room', 'bed_space', 'partition', 'other'] as const;
// Rooms and bed spaces only.
export const SHARED_PROPERTY_TYPES = ['room', 'bed_space', 'partition'] as const;
export const TENANT_TYPES = ['male', 'female', 'family', 'couple', 'any'] as const;
export const FOOD_PREFERENCES = ['any', 'vegetarian'] as const;
export const JOB_TYPES = ['full_time', 'part_time', 'contract', 'temporary', 'internship', 'freelance'] as const;
export const WORK_MODES = ['onsite', 'remote', 'hybrid'] as const;
export const EXPERIENCE_LEVELS = ['entry', 'junior', 'mid', 'senior', 'lead'] as const;
export const JOB_SECTORS = [
  'sales', 'admin', 'accounting', 'it', 'engineering', 'construction', 'hospitality', 'retail', 'driving',
  'healthcare', 'education', 'marketing', 'security', 'cleaning', 'beauty', 'logistics', 'other',
] as const;

export const SERVICE_TYPES = [
  'movers', 'cleaning', 'ac_repair', 'handyman', 'plumbing', 'electrical', 'painting', 'pest_control', 'carpentry',
  'tutoring', 'beauty', 'car_service', 'it_repair', 'events', 'pets', 'domestic', 'pro_services', 'consultancy', 'health', 'web', 'other',
] as const;
export const PRICE_UNITS = ['fixed', 'hour', 'visit', 'day', 'quote'] as const;

type Rule =
  | { kind: 'text'; max: number }
  | { kind: 'int'; min: number; max: number }
  | { kind: 'enum'; values: readonly string[] }
  | { kind: 'bool' };

const RULES: Record<string, Record<string, Rule>> = {
  // Goods: the item type within the sub-category (checked against the sub-category below).
  goods: {
    itemType: { kind: 'text', max: 40 },
  },
  // Motors: itemType is used by motorcycles, parts, boats, heavy vehicles and plates; cars use make.
  motors: {
    itemType: { kind: 'text', max: 40 },
    make: { kind: 'text', max: 40 },
    model: { kind: 'text', max: 60 },
    year: { kind: 'int', min: 1950, max: CURRENT_YEAR + 1 },
    mileage: { kind: 'int', min: 0, max: 2_000_000 },
    transmission: { kind: 'enum', values: MOTORS_TRANSMISSIONS },
    fuel: { kind: 'enum', values: MOTORS_FUELS },
    bodyType: { kind: 'enum', values: MOTORS_BODY_TYPES },
  },
  property: {
    purpose: { kind: 'enum', values: PROPERTY_PURPOSES },
    propertyType: { kind: 'enum', values: PROPERTY_TYPES },
    bedrooms: { kind: 'int', min: 0, max: 20 },
    bathrooms: { kind: 'int', min: 0, max: 20 },
    sizeSqft: { kind: 'int', min: 50, max: 1_000_000 },
    furnished: { kind: 'bool' },
    rentPeriod: { kind: 'enum', values: RENT_PERIODS },
    advertiserType: { kind: 'enum', values: ADVERTISER_TYPES },
    // Advertising permit (Dubai DLD/Trakheesi, Abu Dhabi Madhmoun or the local authority).
    permitNumber: { kind: 'text', max: 40 },
    brn: { kind: 'text', max: 20 },
    // Shared housing: who can move in, kitchen preference, nearest metro, bills.
    tenant: { kind: 'enum', values: TENANT_TYPES },
    food: { kind: 'enum', values: FOOD_PREFERENCES },
    metro: { kind: 'text', max: 60 },
    billsIncluded: { kind: 'bool' },
  },
  // The ad's price is the monthly salary (AED); salaryMax is the optional top of the range.
  jobs: {
    company: { kind: 'text', max: 80 },
    sector: { kind: 'enum', values: JOB_SECTORS },
    jobType: { kind: 'enum', values: JOB_TYPES },
    workMode: { kind: 'enum', values: WORK_MODES },
    experience: { kind: 'enum', values: EXPERIENCE_LEVELS },
    salaryMax: { kind: 'int', min: 0, max: 500_000 },
    visa: { kind: 'bool' },
    // Up to three screening questions the applicant answers when applying.
    q1: { kind: 'text', max: 150 },
    q2: { kind: 'text', max: 150 },
    q3: { kind: 'text', max: 150 },
    // "UAE nationals preferred" (Emiratisation roles).
    nationals: { kind: 'bool' },
    // Walk-in interview: date (YYYY-MM-DD), hours and place.
    walkIn: { kind: 'bool' },
    walkInDate: { kind: 'text', max: 10 },
    walkInTime: { kind: 'text', max: 40 },
    walkInPlace: { kind: 'text', max: 120 },
  },
  // Local services: the ad's price is the starting rate, per priceUnit.
  services: {
    serviceType: { kind: 'enum', values: SERVICE_TYPES },
    priceUnit: { kind: 'enum', values: PRICE_UNITS },
    areas: { kind: 'text', max: 120 },
    licensed: { kind: 'bool' },
    sameDay: { kind: 'bool' },
  },
};

function clean(rule: Rule, value: unknown): string | number | boolean | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  switch (rule.kind) {
    case 'text': {
      if (typeof value !== 'string') return undefined;
      const v = value.replace(/\s+/g, ' ').trim().slice(0, rule.max);
      return v || undefined;
    }
    case 'int': {
      const n = typeof value === 'number' ? value : Number(String(value).replace(/[,\s]/g, ''));
      return Number.isInteger(n) && n >= rule.min && n <= rule.max ? n : undefined;
    }
    case 'enum':
      return typeof value === 'string' && rule.values.includes(value.toLowerCase()) ? value.toLowerCase() : undefined;
    case 'bool':
      if (value === true || value === 'true' || value === 'yes') return true;
      if (value === false || value === 'false' || value === 'no') return false;
      return undefined;
  }
}

// Keeps only the known keys for the category, with valid values. Other categories get {}.
// For goods and motors, the item type must belong to the sub-category, otherwise it is dropped.
export function sanitizeAttributes(category: string | undefined, input: unknown, subcategory?: string | null): Record<string, string | number | boolean> {
  const rules = category ? RULES[category] : undefined;
  if (!rules || !input || typeof input !== 'object' || Array.isArray(input)) return {};
  const out: Record<string, string | number | boolean> = {};
  for (const [key, rule] of Object.entries(rules)) {
    const v = clean(rule, (input as Record<string, unknown>)[key]);
    if (v !== undefined) out[key] = v;
  }
  if (category === 'jobs') {
    if (out.walkInDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(out.walkInDate))) delete out.walkInDate;
    if (out.walkIn !== true) {
      delete out.walkInDate;
      delete out.walkInTime;
      delete out.walkInPlace;
    }
  }
  if (category && TAXONOMIES[category] && out.itemType !== undefined && !isItemType(category, subcategory, String(out.itemType).toLowerCase())) delete out.itemType;
  else if (out.itemType !== undefined) out.itemType = String(out.itemType).toLowerCase();
  return out;
}

export interface AttributeFilterClause {
  sql: string;
  params: Record<string, unknown>;
}

// "attributes->>'year'" as an integer, or NULL when the stored value is not a whole number,
// so a malformed row can never make the cast fail the whole query.
const intExpr = (key: string) =>
  `(CASE WHEN listing.attributes->>'${key}' ~ '^[0-9]+$' THEN (listing.attributes->>'${key}')::int END)`;

const intParam = (raw: unknown, min: number, max: number): number | undefined => {
  const n = Number(raw);
  return raw !== undefined && raw !== '' && Number.isInteger(n) && n >= min && n <= max ? n : undefined;
};

// Search filters on attributes. Keys are fixed in code; values are always bound parameters.
export function attributeFilterClauses(filters: Record<string, unknown>): AttributeFilterClause[] {
  const out: AttributeFilterClause[] = [];
  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

  const make = text(filters.make, 40);
  if (make) out.push({ sql: "LOWER(listing.attributes->>'make') = LOWER(:attrMake)", params: { attrMake: make } });

  const model = text(filters.model, 60);
  if (model) {
    const like = `%${model.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    out.push({ sql: "listing.attributes->>'model' ILIKE :attrModel", params: { attrModel: like } });
  }

  const yearMin = intParam(filters.yearMin, 1950, CURRENT_YEAR + 1);
  if (yearMin !== undefined) out.push({ sql: `${intExpr('year')} >= :attrYearMin`, params: { attrYearMin: yearMin } });
  const yearMax = intParam(filters.yearMax, 1950, CURRENT_YEAR + 1);
  if (yearMax !== undefined) out.push({ sql: `${intExpr('year')} <= :attrYearMax`, params: { attrYearMax: yearMax } });
  const mileageMax = intParam(filters.mileageMax, 0, 2_000_000);
  if (mileageMax !== undefined) out.push({ sql: `${intExpr('mileage')} <= :attrMileageMax`, params: { attrMileageMax: mileageMax } });

  const enumFilter = (key: string, values: readonly string[], param: string) => {
    const v = typeof filters[key] === 'string' ? (filters[key] as string).toLowerCase() : undefined;
    if (v && values.includes(v)) out.push({ sql: `listing.attributes->>'${key}' = :${param}`, params: { [param]: v } });
  };
  enumFilter('transmission', MOTORS_TRANSMISSIONS, 'attrTransmission');
  enumFilter('fuel', MOTORS_FUELS, 'attrFuel');
  enumFilter('bodyType', MOTORS_BODY_TYPES, 'attrBodyType');
  enumFilter('purpose', PROPERTY_PURPOSES, 'attrPurpose');
  enumFilter('propertyType', PROPERTY_TYPES, 'attrPropertyType');
  // shared=true means any room, bed space or partition.
  if (filters.shared === 'true') {
    out.push({ sql: "listing.attributes->>'propertyType' IN (:...attrShared)", params: { attrShared: [...SHARED_PROPERTY_TYPES] } });
  }
  // A "male" search also matches ads open to anyone.
  const tenant = typeof filters.tenant === 'string' ? filters.tenant.toLowerCase() : '';
  if (tenant !== 'any' && (TENANT_TYPES as readonly string[]).includes(tenant)) {
    out.push({ sql: "listing.attributes->>'tenant' IN (:...attrTenant)", params: { attrTenant: [tenant, 'any'] } });
  }
  enumFilter('food', FOOD_PREFERENCES, 'attrFood');
  const metro = text(filters.metro, 60);
  if (metro) {
    const like = `%${metro.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    out.push({ sql: "listing.attributes->>'metro' ILIKE :attrMetro", params: { attrMetro: like } });
  }
  if (filters.billsIncluded === 'true') out.push({ sql: "listing.attributes->>'billsIncluded' = 'true'", params: {} });
  enumFilter('jobType', JOB_TYPES, 'attrJobType');
  enumFilter('workMode', WORK_MODES, 'attrWorkMode');
  enumFilter('experience', EXPERIENCE_LEVELS, 'attrExperience');
  enumFilter('sector', JOB_SECTORS, 'attrSector');

  // "Pays at least X a month": the top of the advertised range reaches X.
  const salaryFrom = intParam(filters.salaryFrom, 0, 500_000);
  if (salaryFrom !== undefined) {
    out.push({
      sql: `COALESCE(${intExpr('salaryMax')}, listing.price) >= :attrSalaryFrom`,
      params: { attrSalaryFrom: salaryFrom },
    });
  }
  if (filters.visa === 'true') out.push({ sql: "listing.attributes->>'visa' = 'true'", params: {} });
  if (filters.nationals === 'true') out.push({ sql: "listing.attributes->>'nationals' = 'true'", params: {} });
  // Walk-ins that have not happened yet (or have no date).
  if (filters.walkIn === 'true') {
    out.push({ sql: "listing.attributes->>'walkIn' = 'true' AND COALESCE(listing.attributes->>'walkInDate', '9999-12-31') >= to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD')", params: {} });
  }
  if (filters.verifiedEmployer === 'true') {
    out.push({ sql: 'EXISTS (SELECT 1 FROM users vu WHERE vu.id = listing."userId" AND vu.employer_verified = true)', params: {} });
  }
  enumFilter('serviceType', SERVICE_TYPES, 'attrServiceType');
  // Goods/motors item type (used with a sub-category); only slug characters reach the query.
  const itemType = typeof filters.itemType === 'string' ? filters.itemType.toLowerCase() : '';
  if (/^[a-z0-9-]{1,40}$/.test(itemType)) out.push({ sql: "listing.attributes->>'itemType' = :attrItemType", params: { attrItemType: itemType } });
  if (filters.licensed === 'true') out.push({ sql: "listing.attributes->>'licensed' = 'true'", params: {} });
  if (filters.sameDay === 'true') out.push({ sql: "listing.attributes->>'sameDay' = 'true'", params: {} });

  // bedrooms=0 is a studio; bedrooms=5 means 5 or more, as on most UAE property sites.
  const bedrooms = intParam(filters.bedrooms, 0, 20);
  if (bedrooms !== undefined) {
    out.push(
      bedrooms >= 5
        ? { sql: `${intExpr('bedrooms')} >= :attrBedrooms`, params: { attrBedrooms: bedrooms } }
        : { sql: `${intExpr('bedrooms')} = :attrBedrooms`, params: { attrBedrooms: bedrooms } },
    );
  }

  if (filters.furnished === 'true' || filters.furnished === 'false') {
    out.push({ sql: "listing.attributes->>'furnished' = :attrFurnished", params: { attrFurnished: filters.furnished } });
  }
  return out;
}

export const ATTRIBUTE_FILTER_KEYS = [
  'make', 'model', 'yearMin', 'yearMax', 'mileageMax', 'transmission', 'fuel', 'bodyType',
  'purpose', 'propertyType', 'bedrooms', 'furnished',
  'jobType', 'workMode', 'experience', 'sector', 'salaryFrom', 'visa', 'verifiedEmployer', 'nationals', 'walkIn',
  'serviceType', 'licensed', 'sameDay', 'itemType',
  'shared', 'tenant', 'food', 'metro', 'billsIncluded',
] as const;
