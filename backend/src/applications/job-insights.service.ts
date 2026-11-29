import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';

// Below this many ads a median says more about one employer than the market, so it is hidden.
export const MIN_SAMPLE = 3;

export type SalaryRow = { sector: string; emirate: string | null; ads: number; low: number; median: number; high: number };

// Monthly salaries advertised on Suqly job ads over the last 12 months (live and closed ads).
@Injectable()
export class JobInsightsService {
  private cache: { at: number; data: { bySector: SalaryRow[]; bySectorEmirate: SalaryRow[]; ads: number } } | null = null;

  constructor(@InjectRepository(Listing) private listings: Repository<Listing>) {}

  async salaries() {
    if (this.cache && Date.now() - this.cache.at < 30 * 60_000) return this.cache.data;
    const rows: any[] = await this.listings.query(
      `SELECT COALESCE(attributes->>'sector', 'other') AS sector, emirate,
              GROUPING(emirate) AS all_emirates, count(*)::int AS ads,
              percentile_cont(0.25) WITHIN GROUP (ORDER BY price) AS low,
              percentile_cont(0.5) WITHIN GROUP (ORDER BY price) AS median,
              percentile_cont(0.75) WITHIN GROUP (ORDER BY price) AS high
         FROM listings
        WHERE category = 'jobs' AND price >= 500 AND price <= 200000
          AND status IN ('active', 'reserved', 'sold', 'expired', 'paused')
          AND "createdAt" > now() - interval '365 days'
        GROUP BY GROUPING SETS ((COALESCE(attributes->>'sector', 'other')), (COALESCE(attributes->>'sector', 'other'), emirate))`,
    );
    const round = (n: unknown) => Math.round(Number(n) / 50) * 50;
    const kept = rows
      .filter((r) => Number(r.ads) >= MIN_SAMPLE)
      .map((r) => ({ sector: r.sector, emirate: Number(r.all_emirates) ? null : r.emirate, ads: Number(r.ads), low: round(r.low), median: round(r.median), high: round(r.high) }))
      .sort((a, b) => b.median - a.median);
    const data = {
      bySector: kept.filter((r) => r.emirate === null),
      bySectorEmirate: kept.filter((r) => r.emirate !== null),
      ads: rows.filter((r) => Number(r.all_emirates)).reduce((n, r) => n + Number(r.ads), 0),
    };
    this.cache = { at: Date.now(), data };
    return data;
  }
}
