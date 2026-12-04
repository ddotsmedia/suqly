import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Listing } from './listing.entity';
import { attributeFilterClauses, PROPERTY_PURPOSES, PROPERTY_TYPES } from './listing-attributes';

// Price guide: what similar items are listed for, from live and sold ads of the last 12 months.
// Every figure is a percentile of real asking prices; nothing is estimated or modelled.

export const PRICE_GUIDE_MIN_SAMPLE = 3;
export const PRICE_GUIDE_WINDOW_DAYS = 365;
const MAX_GROUPS = 24;
const EMIRATES = ['dubai', 'abudhabi', 'sharjah', 'ajman', 'umm_al_quwain', 'ras_al_khaimah', 'fujairah', 'al_ain'];

export type PriceGuideVertical = 'motors' | 'property';

export interface PriceStats {
  count: number;
  median: number;
  p25: number;
  p75: number;
  min: number;
  max: number;
}

export interface PriceGroup extends PriceStats {
  key: string;
  label: string;
}

export interface PriceGuide {
  vertical: PriceGuideVertical;
  filters: Record<string, string | number>;
  sample: number;
  summary: PriceStats | null;
  groupBy: string;
  groups: PriceGroup[];
  byBedrooms?: PriceGroup[];
  windowDays: number;
}

interface RawStats {
  key?: string | null;
  label?: string | null;
  count: string | number;
  median: string | number | null;
  p25: string | number | null;
  p75: string | number | null;
  min: string | number | null;
  max: string | number | null;
}

export function toStats(r: RawStats): PriceStats {
  const n = (v: unknown) => Math.round(Number(v) || 0);
  return { count: Number(r.count) || 0, median: n(r.median), p25: n(r.p25), p75: n(r.p75), min: n(r.min), max: n(r.max) };
}

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

// Only known keys survive, so the filters echoed back (and used in cache keys) are clean.
export function normaliseFilters(vertical: PriceGuideVertical, raw: Record<string, unknown>): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  const emirate = text(raw.emirate, 30)?.toLowerCase();
  if (emirate && EMIRATES.includes(emirate)) out.emirate = emirate;
  if (vertical === 'motors') {
    const make = text(raw.make, 40);
    if (make) out.make = make;
    const model = make ? text(raw.model, 60) : undefined;
    if (model) out.model = model;
  } else {
    const purpose = text(raw.purpose, 10)?.toLowerCase();
    out.purpose = purpose && (PROPERTY_PURPOSES as readonly string[]).includes(purpose) ? purpose : 'rent';
    const type = text(raw.propertyType, 20)?.toLowerCase();
    if (type && (PROPERTY_TYPES as readonly string[]).includes(type)) out.propertyType = type;
    const bedrooms = Number(raw.bedrooms);
    if (raw.bedrooms !== undefined && raw.bedrooms !== '' && Number.isInteger(bedrooms) && bedrooms >= 0 && bedrooms <= 5) out.bedrooms = bedrooms;
    // One area (used by the area guides); only together with its emirate.
    const community = out.emirate ? text(raw.community, 60) : undefined;
    if (community) out.community = community;
  }
  return out;
}

// What the breakdown is grouped by: one level below the most specific filter given.
// Free-text values (make, model, community) are grouped case-insensitively and labelled with
// their most common spelling, so "toyota" and "Toyota" count together and "JVC" stays "JVC".
export function groupingFor(vertical: PriceGuideVertical, f: Record<string, string | number>): { name: string; expr: string; label: string } {
  const text = (raw: string) => ({ expr: `LOWER(TRIM(${raw}))`, label: `MODE() WITHIN GROUP (ORDER BY TRIM(${raw}))` });
  if (vertical === 'motors') {
    if (f.model) {
      const year = "(CASE WHEN listing.attributes->>'year' ~ '^[0-9]+$' THEN listing.attributes->>'year' END)";
      return { name: 'year', expr: year, label: year };
    }
    if (f.make) return { name: 'model', ...text("listing.attributes->>'model'") };
    return { name: 'make', ...text("listing.attributes->>'make'") };
  }
  if (f.community) return { name: 'propertyType', expr: "listing.attributes->>'propertyType'", label: "listing.attributes->>'propertyType'" };
  if (f.emirate) return { name: 'community', ...text('listing.community') };
  return { name: 'emirate', expr: 'listing.emirate::text', label: 'listing.emirate::text' };
}

const STATS_SQL = [
  ['COUNT(*)', 'count'],
  ['percentile_cont(0.5) WITHIN GROUP (ORDER BY listing.price)', 'median'],
  ['percentile_cont(0.25) WITHIN GROUP (ORDER BY listing.price)', 'p25'],
  ['percentile_cont(0.75) WITHIN GROUP (ORDER BY listing.price)', 'p75'],
  ['MIN(listing.price)', 'min'],
  ['MAX(listing.price)', 'max'],
] as const;

@Injectable()
export class PriceGuideService {
  constructor(@InjectRepository(Listing) private listings: Repository<Listing>) {}

  private base(vertical: PriceGuideVertical, f: Record<string, string | number>): SelectQueryBuilder<Listing> {
    const qb = this.listings
      .createQueryBuilder('listing')
      .where('listing.category = :category', { category: vertical })
      .andWhere("listing.status IN ('active', 'sold')")
      .andWhere('listing.price > 0')
      .andWhere("listing.currency = 'AED'")
      .andWhere(`listing.createdAt >= NOW() - INTERVAL '${PRICE_GUIDE_WINDOW_DAYS} days'`);
    if (f.emirate) qb.andWhere('listing.emirate = :emirate', { emirate: f.emirate });
    // Rents are compared per year; monthly-rent ads would drag the figures down, so leave them out.
    if (vertical === 'property') qb.andWhere("COALESCE(listing.attributes->>'rentPeriod', 'yearly') <> 'monthly'");
    // Exact model match here (the browse filter is a substring match).
    const { model, community, ...rest } = f;
    for (const c of attributeFilterClauses(rest)) qb.andWhere(c.sql, c.params);
    if (community) qb.andWhere('LOWER(TRIM(listing.community)) = LOWER(:pgCommunity)', { pgCommunity: community });
    if (model) qb.andWhere("LOWER(TRIM(listing.attributes->>'model')) = LOWER(:pgModel)", { pgModel: model });
    return qb;
  }

  private withStats(qb: SelectQueryBuilder<Listing>): SelectQueryBuilder<Listing> {
    qb.select(STATS_SQL[0][0], STATS_SQL[0][1]);
    for (const [sql, alias] of STATS_SQL.slice(1)) qb.addSelect(sql, alias);
    return qb;
  }

  private async grouped(vertical: PriceGuideVertical, f: Record<string, string | number>, expr: string, label = expr): Promise<PriceGroup[]> {
    const qb = this.withStats(this.base(vertical, f)).addSelect(expr, 'key');
    if (label !== expr) qb.addSelect(label, 'label');
    const rows = await qb
      .andWhere(`${expr} IS NOT NULL AND ${expr} <> ''`)
      .groupBy(expr)
      .having('COUNT(*) >= :minSample', { minSample: PRICE_GUIDE_MIN_SAMPLE })
      .orderBy('COUNT(*)', 'DESC')
      .addOrderBy(expr, 'ASC')
      .limit(MAX_GROUPS)
      .getRawMany<RawStats>();
    return rows.map((r) => ({ key: String(r.key), label: String(r.label ?? r.key), ...toStats(r) }));
  }

  async guide(vertical: string, raw: Record<string, unknown>): Promise<PriceGuide> {
    if (vertical !== 'motors' && vertical !== 'property') throw new NotFoundException('No price guide for this category');
    const filters = normaliseFilters(vertical, raw);
    const overall = toStats((await this.withStats(this.base(vertical, filters)).getRawOne<RawStats>()) ?? { count: 0, median: 0, p25: 0, p75: 0, min: 0, max: 0 });
    const grouping = groupingFor(vertical, filters);
    const groups = overall.count ? await this.grouped(vertical, filters, grouping.expr, grouping.label) : [];
    if (grouping.name === 'year') groups.sort((a, b) => Number(b.key) - Number(a.key));

    const result: PriceGuide = {
      vertical,
      filters,
      sample: overall.count,
      summary: overall.count >= PRICE_GUIDE_MIN_SAMPLE ? overall : null,
      groupBy: grouping.name,
      groups,
      windowDays: PRICE_GUIDE_WINDOW_DAYS,
    };
    if (vertical === 'property' && filters.bedrooms === undefined && overall.count) {
      const bedsExpr = "(CASE WHEN listing.attributes->>'bedrooms' ~ '^[0-9]+$' THEN LEAST((listing.attributes->>'bedrooms')::int, 5)::text END)";
      result.byBedrooms = (await this.grouped(vertical, filters, bedsExpr)).sort((a, b) => Number(a.key) - Number(b.key));
    }
    return result;
  }
}
