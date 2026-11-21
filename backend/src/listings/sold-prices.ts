import { Repository } from 'typeorm';
import { Listing } from './listing.entity';
import { attributeFilterClauses } from './listing-attributes';

// "What did it sell for": the last asking price of ads their sellers marked as sold in the
// past 12 months. Jobs are left out (a salary is not a sale price), as are free and non-AED ads.
export const SOLD_CATEGORIES = ['goods', 'motors', 'property', 'services', 'businesses'] as const;
export const SOLD_WINDOW_DAYS = 365;
const EMIRATE_RE = /^[a-z_]{3,20}$/;
const n = (v: unknown) => (v === null || v === undefined ? null : Math.round(Number(v)));

export async function soldPrices(repo: Repository<Listing>, query: Record<string, unknown>) {
  const category = SOLD_CATEGORIES.includes(String(query.category) as (typeof SOLD_CATEGORIES)[number]) ? String(query.category) : undefined;
  const emirate = typeof query.emirate === 'string' && EMIRATE_RE.test(query.emirate) ? query.emirate : undefined;
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 60) : '';

  const base = () => {
    const qb = repo
      .createQueryBuilder('listing')
      .where("listing.status = 'sold'")
      .andWhere('listing.price > 0')
      .andWhere("listing.currency = 'AED'")
      .andWhere("listing.category IN (:...soldCats)", { soldCats: [...SOLD_CATEGORIES] })
      .andWhere(`listing.updatedAt >= NOW() - INTERVAL '${SOLD_WINDOW_DAYS} days'`);
    if (category) qb.andWhere('listing.category = :category', { category });
    if (emirate) qb.andWhere('listing.emirate = :emirate', { emirate });
    if (q) {
      // Every word must appear in the title, so "iphone 13" does not match every iPhone.
      q.split(/\s+/).slice(0, 5).forEach((w, i) => {
        qb.andWhere(`listing.title ILIKE :w${i}`, { [`w${i}`]: `%${w.replace(/[\\%_]/g, (c) => `\\${c}`)}%` });
      });
    }
    for (const c of attributeFilterClauses(query)) qb.andWhere(c.sql, c.params);
    return qb;
  };

  const [stats, rows] = await Promise.all([
    base()
      .select('COUNT(*)', 'count')
      .addSelect('percentile_cont(0.5) WITHIN GROUP (ORDER BY listing.price)', 'median')
      .addSelect('percentile_cont(0.25) WITHIN GROUP (ORDER BY listing.price)', 'p25')
      .addSelect('percentile_cont(0.75) WITHIN GROUP (ORDER BY listing.price)', 'p75')
      .getRawOne(),
    base()
      .select(['listing.id AS id', 'listing.title AS title', 'listing.price AS price', 'listing.category AS category', 'listing.emirate AS emirate', 'listing.updatedAt AS "soldAt"', 'listing.attributes AS attributes'])
      .addSelect(
        `(SELECT i."thumbnailUrl" FROM listing_images i WHERE i."listingId" = listing.id ORDER BY i.id ASC LIMIT 1)`,
        'thumbnail',
      )
      .orderBy('listing.updatedAt', 'DESC')
      .limit(30)
      .getRawMany(),
  ]);

  const count = Number(stats?.count ?? 0);
  return {
    count,
    // A range from fewer than 3 sales would mislead; show the list only.
    median: count >= 3 ? n(stats.median) : null,
    low: count >= 3 ? n(stats.p25) : null,
    high: count >= 3 ? n(stats.p75) : null,
    windowDays: SOLD_WINDOW_DAYS,
    items: rows.map((r: Record<string, unknown>) => ({
      id: Number(r.id),
      title: String(r.title ?? ''),
      price: Number(r.price),
      category: String(r.category),
      emirate: r.emirate ? String(r.emirate) : null,
      soldAt: r.soldAt,
      thumbnail: r.thumbnail ? String(r.thumbnail) : null,
      attributes: r.attributes ?? {},
    })),
  };
}
