import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';

// Below this many ads a median says more about one employer than the market, so it is hidden.
export const MIN_SAMPLE = 3;

export type SalaryRow = { sector: string; emirate: string | null; ads: number; low: number; median: number; high: number };

// Monthly salaries advertised on Suqly job ads over the last 12 months (live and closed ads).
@Injectable()
export class JobInsightsService {
  private cache: { at: number; data: { bySector: SalaryRow[]; bySectorEmirate: SalaryRow[]; ads: number } } | null = null;

  private overviewCache: { at: number; data: unknown } | null = null;

  constructor(@InjectRepository(Listing) private listings: Repository<Listing>) {}

  // Live numbers for the jobs hub: totals, counts by sector and emirate, upcoming walk-ins and
  // the busiest verified employers. Cached for 5 minutes.
  async overview() {
    if (this.overviewCache && Date.now() - this.overviewCache.at < 5 * 60_000) return this.overviewCache.data;
    const live = "category = 'jobs' AND status = 'active'";
    const today = "to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD')";
    const [totals]: any[] = await this.listings.query(
      `SELECT count(*)::int AS jobs,
              count(*) FILTER (WHERE COALESCE("publishedAt", "createdAt") > now() - interval '24 hours')::int AS "newToday",
              count(*) FILTER (WHERE attributes->>'visa' = 'true')::int AS "withVisa",
              count(*) FILTER (WHERE attributes->>'workMode' = 'remote')::int AS remote,
              count(*) FILTER (WHERE attributes->>'walkIn' = 'true' AND COALESCE(attributes->>'walkInDate', '9999-12-31') >= ${today})::int AS "walkIns"
         FROM listings WHERE ${live}`,
    );
    const bySector: any[] = await this.listings.query(
      `SELECT COALESCE(attributes->>'sector', 'other') AS key, count(*)::int AS n FROM listings WHERE ${live} GROUP BY 1 ORDER BY n DESC`,
    );
    const byEmirate: any[] = await this.listings.query(
      `SELECT emirate AS key, count(*)::int AS n FROM listings WHERE ${live} AND emirate IS NOT NULL GROUP BY 1 ORDER BY n DESC`,
    );
    const employers: any[] = await this.listings.query(
      `SELECT e.slug, e."companyName", e.emirate, count(l.id)::int AS jobs
         FROM employer_profiles e JOIN listings l ON l."userId" = e."userId" AND l.category = 'jobs' AND l.status = 'active'
        WHERE e.status = 'approved' GROUP BY e.id ORDER BY jobs DESC, e."companyName" LIMIT 8`,
    );
    const [{ n: verified }]: any[] = await this.listings.query(`SELECT count(*)::int AS n FROM employer_profiles WHERE status = 'approved'`);
    // Next 6 walk-ins, soonest first (ids by raw SQL, then the cards with photos and employer).
    const ids: number[] = (
      await this.listings.query(
        `SELECT id FROM listings WHERE ${live} AND attributes->>'walkIn' = 'true'
            AND COALESCE(attributes->>'walkInDate', '9999-12-31') >= ${today}
          ORDER BY attributes->>'walkInDate' ASC NULLS LAST, "createdAt" DESC LIMIT 6`,
      )
    ).map((r: any) => Number(r.id));
    const found = ids.length ? await this.listings.find({ where: { id: In(ids) }, relations: ['images', 'user'] }) : [];
    const walkIns = ids.map((id) => found.find((l) => Number(l.id) === id)).filter(Boolean);
    const data = {
      totals: { ...totals, verifiedEmployers: Number(verified) },
      bySector: bySector.map((r) => ({ key: r.key, count: Number(r.n) })),
      byEmirate: byEmirate.map((r) => ({ key: r.key, count: Number(r.n) })),
      employers: employers.map((r) => ({ slug: r.slug, companyName: r.companyName, emirate: r.emirate, jobs: Number(r.jobs) })),
      walkIns,
    };
    this.overviewCache = { at: Date.now(), data };
    return data;
  }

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
