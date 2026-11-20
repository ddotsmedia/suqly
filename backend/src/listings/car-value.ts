import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Listing } from './listing.entity';
import { CURRENT_YEAR } from './listing-attributes';

// "What's my car worth?": an asking-price range from similar Suqly ads, each adjusted to the
// asked year and mileage. A guide for sellers and buyers, not a valuation or an offer.
const YEAR_RATE = 0.9; // a year older ≈ 10% lower price
const PER_10K_KM = 0.015; // 10,000 km more ≈ 1.5% lower price
export type Comparable = { id: number; title: string; price: number; year: number; mileage: number | null; emirate: string };

export function adjustedPrice(c: { price: number; year: number; mileage: number | null }, year: number, mileage: number | null): number {
  let p = c.price * Math.pow(YEAR_RATE, c.year - year);
  if (mileage != null && c.mileage != null) p *= Math.min(1.3, Math.max(0.7, 1 - (PER_10K_KM * (mileage - c.mileage)) / 10_000));
  return p;
}

const pct = (sorted: number[], q: number) => {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  return sorted[lo] + (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (pos - lo);
};
const round500 = (n: number) => Math.round(n / 500) * 500;

export function estimate(comps: Comparable[], year: number, mileage: number | null) {
  const values = comps.map((c) => adjustedPrice(c, year, mileage)).sort((a, b) => a - b);
  if (values.length < 3) return null;
  return {
    low: round500(pct(values, 0.25)),
    mid: round500(pct(values, 0.5)),
    high: round500(pct(values, 0.75)),
    confidence: values.length >= 10 ? 'good' : values.length >= 5 ? 'fair' : 'low',
  } as const;
}

export async function carValue(repo: Repository<Listing>, q: Record<string, unknown>) {
  const make = typeof q.make === 'string' ? q.make.trim().slice(0, 40) : '';
  const model = typeof q.model === 'string' ? q.model.trim().slice(0, 60) : '';
  const year = Number(q.year);
  const mileageRaw = q.mileage === undefined || q.mileage === '' ? null : Number(q.mileage);
  if (!make) throw new BadRequestException('Choose the make');
  if (!Number.isInteger(year) || year < 1970 || year > CURRENT_YEAR + 1) throw new BadRequestException('Choose the year');
  const mileage = mileageRaw != null && Number.isFinite(mileageRaw) && mileageRaw >= 0 && mileageRaw <= 2_000_000 ? Math.round(mileageRaw) : null;

  const yearExpr = "(CASE WHEN l.attributes->>'year' ~ '^[0-9]+$' THEN (l.attributes->>'year')::int END)";
  const kmExpr = "(CASE WHEN l.attributes->>'mileage' ~ '^[0-9]+$' THEN (l.attributes->>'mileage')::int END)";
  const find = async (withModel: boolean, span: number): Promise<Comparable[]> => {
    const params: unknown[] = [make, year - span, year + span];
    let sql = `SELECT l.id, l.title, l.price, ${yearExpr} AS year, ${kmExpr} AS mileage, l.emirate
      FROM listings l
      WHERE l.category = 'motors' AND l.status IN ('active', 'sold', 'reserved') AND l.price > 1000 AND l.currency = 'AED'
        AND l."createdAt" >= now() - interval '365 days'
        AND LOWER(TRIM(l.attributes->>'make')) = LOWER($1) AND ${yearExpr} BETWEEN $2 AND $3`;
    if (withModel && model) sql += ` AND LOWER(TRIM(l.attributes->>'model')) = LOWER($${params.push(model)})`;
    const rows: Record<string, unknown>[] = await repo.query(`${sql} ORDER BY abs(${yearExpr} - ${year}) ASC, l."createdAt" DESC LIMIT 60`, params);
    return rows.map((r) => ({ id: Number(r.id), title: String(r.title), price: Number(r.price), year: Number(r.year), mileage: r.mileage == null ? null : Number(r.mileage), emirate: String(r.emirate ?? '') }));
  };

  // Same model within 2 years, then within 4, then any model of the make (less precise).
  let basis: 'model' | 'make' = 'model';
  let comps = model ? await find(true, 2) : [];
  if (model && comps.length < 3) comps = await find(true, 4);
  if (comps.length < 3) {
    basis = 'make';
    comps = await find(false, 3);
  }
  // Drop extreme outliers (typos like an extra zero) before estimating.
  if (comps.length >= 5) {
    const sorted = comps.map((c) => adjustedPrice(c, year, mileage)).sort((a, b) => a - b);
    const med = pct(sorted, 0.5);
    comps = comps.filter((c) => {
      const v = adjustedPrice(c, year, mileage);
      return v > med / 3 && v < med * 3;
    });
  }
  return {
    query: { make, model: model || null, year, mileage },
    basis,
    sample: comps.length,
    estimate: estimate(comps, year, mileage),
    comparables: comps.slice(0, 6),
  };
}
