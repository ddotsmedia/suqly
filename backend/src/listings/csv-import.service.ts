import { BadRequestException, Injectable } from '@nestjs/common';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import { ListingsService, LISTING_CATEGORIES, LISTING_CONDITIONS, LISTING_EMIRATES, validateListingInput } from './listings.service';
import { sanitizeAttributes } from './listing-attributes';

// Bulk upload for dealers and agents: one ad per CSV row, created through the same checks as
// the sell form. Ads are saved as drafts (or published straight away if asked); photos are
// added afterwards from the dashboard. Up to 100 rows per file.
export const CSV_MAX_ROWS = 100;
export const CSV_MAX_BYTES = 1024 * 1024;

const BASE_COLUMNS = ['title', 'category', 'subcategory', 'price', 'description', 'condition', 'emirate', 'community'];
const ATTRIBUTE_COLUMNS = [
  'make', 'model', 'year', 'mileage', 'transmission', 'fuel', 'bodyType',
  'purpose', 'propertyType', 'bedrooms', 'bathrooms', 'sizeSqft', 'furnished',
  'company', 'sector', 'jobType', 'workMode', 'experience', 'salaryMax', 'visa',
];
export const CSV_COLUMNS = [...BASE_COLUMNS, ...ATTRIBUTE_COLUMNS];

export type RowProblem = { row: number; error: string };
export type ParsedRow = { row: number; data: Record<string, any> };

// Spreadsheet-friendly values: "Abu Dhabi" → abudhabi, "Like new" → like-new, header case ignored.
const slug = (v: string) => v.trim().toLowerCase().replace(/[\s-]+/g, '_');
const EMIRATE_ALIASES: Record<string, string> = { abu_dhabi: 'abudhabi', uaq: 'umm_al_quwain', rak: 'ras_al_khaimah', alain: 'al_ain' };

export function normaliseRow(raw: Record<string, string>): Record<string, any> {
  const r: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const key = CSV_COLUMNS.find((c) => c.toLowerCase() === k.trim().toLowerCase().replace(/[\s_]/g, ''))
      ?? CSV_COLUMNS.find((c) => c.toLowerCase() === k.trim().toLowerCase());
    if (key && typeof v === 'string' && v.trim() !== '') r[key] = v.trim();
  }
  const emirate = r.emirate ? EMIRATE_ALIASES[slug(r.emirate)] ?? slug(r.emirate) : '';
  const condition = r.condition ? r.condition.trim().toLowerCase().replace(/\s+/g, '-') : undefined;
  const attributes: Record<string, string> = {};
  for (const c of ATTRIBUTE_COLUMNS) if (r[c] !== undefined) attributes[c] = /^(yes|no|true|false)$/i.test(r[c]) ? r[c].toLowerCase() : r[c];
  for (const c of ['transmission', 'fuel', 'bodyType', 'purpose', 'propertyType', 'sector', 'jobType', 'workMode', 'experience']) {
    if (attributes[c]) attributes[c] = slug(attributes[c]);
  }
  return {
    title: r.title ?? '',
    category: r.category ? r.category.toLowerCase() : '',
    subcategory: r.subcategory ? r.subcategory.toLowerCase() : undefined,
    price: r.price,
    description: r.description,
    condition,
    emirate,
    community: r.community,
    currency: 'AED',
    attributes,
  };
}

// Checks one row the same way the sell form is checked, without saving. Returns an error or null.
export function rowProblem(d: Record<string, any>): string | null {
  try {
    validateListingInput(d);
  } catch (e) {
    return (e as Error).message;
  }
  if (!LISTING_EMIRATES.includes(d.emirate)) return `Emirate must be one of: ${LISTING_EMIRATES.join(', ')}`;
  if (d.condition && !LISTING_CONDITIONS.includes(d.condition)) return `Condition must be one of: ${LISTING_CONDITIONS.join(', ')}`;
  if (!LISTING_CATEGORIES.includes(d.category)) return `Category must be one of: ${LISTING_CATEGORIES.join(', ')}`;
  const given = Object.keys(d.attributes ?? {}).filter((k) => d.attributes[k] !== '');
  const kept = sanitizeAttributes(d.category, d.attributes, d.subcategory);
  const dropped = given.filter((k) => kept[k] === undefined && ['motors', 'property', 'jobs'].includes(d.category));
  if (dropped.length) return `Check these values: ${dropped.join(', ')}`;
  return null;
}

@Injectable()
export class CsvImportService {
  constructor(private readonly listings: ListingsService) {}

  async parseCSV(buffer: Buffer): Promise<Record<string, string>[]> {
    if (buffer.length > CSV_MAX_BYTES) throw new BadRequestException('The file is too large (1 MB at most).');
    return new Promise((resolve, reject) => {
      const rows: Record<string, string>[] = [];
      Readable.from([buffer.toString('utf8').replace(/^\uFEFF/, '')])
        .pipe(csvParser())
        .on('data', (row: Record<string, string>) => {
          if (rows.length <= CSV_MAX_ROWS) rows.push(row);
        })
        .on('end', () => resolve(rows))
        .on('error', (error) => reject(new BadRequestException(`Could not read the CSV: ${error.message}`)));
    });
  }

  async check(buffer: Buffer): Promise<{ total: number; valid: ParsedRow[]; problems: RowProblem[] }> {
    const raw = await this.parseCSV(buffer);
    if (!raw.length) throw new BadRequestException('The file has no rows. Use the template and keep the header line.');
    if (raw.length > CSV_MAX_ROWS) throw new BadRequestException(`Up to ${CSV_MAX_ROWS} ads per file. Split it into smaller files.`);
    const valid: ParsedRow[] = [];
    const problems: RowProblem[] = [];
    raw.forEach((r, i) => {
      const data = normaliseRow(r);
      const problem = rowProblem(data);
      if (problem) problems.push({ row: i + 2, error: problem });
      else valid.push({ row: i + 2, data });
    });
    return { total: raw.length, valid, problems };
  }

  // Creates the valid rows; with publish, puts each one live as well.
  async importListings(buffer: Buffer, userId: number, publish = false) {
    const { total, valid, problems } = await this.check(buffer);
    const created: { row: number; id: number; status: string }[] = [];
    for (const r of valid) {
      try {
        const listing = await this.listings.create(userId, r.data);
        let status = 'draft';
        if (publish) {
          try {
            status = (await this.listings.publish(listing.id, userId)).status;
          } catch (e) {
            problems.push({ row: r.row, error: `Saved as a draft but not published: ${(e as Error).message}` });
          }
        }
        created.push({ row: r.row, id: listing.id, status });
      } catch (e) {
        problems.push({ row: r.row, error: (e as Error).message });
      }
    }
    problems.sort((a, b) => a.row - b.row);
    return { total, created, problems };
  }

  generateTemplate(): string {
    const rows = [
      CSV_COLUMNS,
      ['Toyota Camry 2021 GLE, full service history', 'motors', '', '68000', 'One owner, GCC specs, no accidents.', 'used', 'dubai', 'Al Quoz', 'Toyota', 'Camry', '2021', '54000', 'automatic', 'petrol', 'sedan', '', '', '', '', '', '', '', '', '', '', '', '', ''],
      ['2 bedroom apartment in JVC, chiller free', 'property', '', '85000', 'Balcony, parking, near Circle Mall.', '', 'dubai', 'Jumeirah Village Circle', '', '', '', '', '', '', '', 'rent', 'apartment', '2', '2', '1150', 'no', '', '', '', '', '', '', ''],
      ['Sales executive, car showroom', 'jobs', '', '5000', 'Arabic and English, UAE driving licence.', '', 'sharjah', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Al Noor Motors', 'sales', 'full_time', 'onsite', 'junior', '8000', 'yes'],
    ];
    const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    return rows.map((r) => r.map(esc).join(',')).join('\n') + '\n';
  }
}
