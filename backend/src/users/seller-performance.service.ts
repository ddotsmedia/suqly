import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { dubaiDays, dubaiMidnight } from '../admin/admin-analytics.service';
import { TrafficService } from '../analytics/traffic.service';

const DAY = 24 * 60 * 60 * 1000;
export const PERFORMANCE_RANGES = [7, 30, 90] as const;
// Timestamps are stored in the session zone; group them by UAE calendar day.
const dxb = (col: string) => `((${col}) AT TIME ZONE current_setting('TimeZone') AT TIME ZONE 'Asia/Dubai')`;
const n = (v: unknown) => Number(v ?? 0) || 0;

export type Tip = { tone: 'warn' | 'info'; text: string; action?: 'edit' | 'bump' | 'republish' };
export type AdPerformance = {
  id: number;
  title: string;
  status: string;
  category: string;
  price: number;
  photos: number;
  descLength: number;
  ageDays: number;
  views: number;
  viewsPerDay: number;
  enquiries: number;
  saves: number;
  offers: number;
  conversion: number | null; // enquiries per 100 views
  categoryMedianViews: number | null;
  categoryMedianPrice: number | null;
  tips: Tip[];
};

// Plain-language advice for one ad, from its own numbers compared with similar live ads.
export function tipsFor(ad: Omit<AdPerformance, 'tips'>): Tip[] {
  const tips: Tip[] = [];
  if (ad.status === 'expired' || ad.status === 'paused') {
    tips.push({ tone: 'warn', text: 'This ad is not on the site. Publish it again to get views.', action: 'republish' });
    return tips;
  }
  if (!ad.photos) tips.push({ tone: 'warn', text: 'Add photos. Ads without pictures get far fewer messages.', action: 'edit' });
  else if (ad.photos < 3) tips.push({ tone: 'info', text: 'Add a few more photos from different angles.', action: 'edit' });
  if (ad.descLength < 40) tips.push({ tone: 'warn', text: 'Write a longer description: condition, age, size and why you are selling.', action: 'edit' });
  if (!ad.price && ad.category !== 'jobs') tips.push({ tone: 'warn', text: 'Add a price. Buyers skip ads that say "price on request".', action: 'edit' });
  if (ad.views >= 30 && ad.enquiries === 0) {
    tips.push(
      ad.categoryMedianPrice && ad.price > ad.categoryMedianPrice * 1.2
        ? { tone: 'warn', text: `Many people look but nobody asks. Your price is above the typical AED ${Math.round(ad.categoryMedianPrice).toLocaleString('en-US')} for this category.`, action: 'edit' }
        : { tone: 'info', text: 'Many people look but nobody asks yet. Better photos or more detail usually help.', action: 'edit' },
    );
  }
  if (ad.ageDays >= 3 && ad.categoryMedianViews && ad.viewsPerDay * ad.ageDays < ad.categoryMedianViews / 2) {
    tips.push({ tone: 'info', text: 'Fewer views than similar ads. Use your free weekly bump to move it to the top.', action: 'bump' });
  }
  return tips;
}

@Injectable()
export class SellerPerformanceService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly traffic: TrafficService,
  ) {}

  async forSeller(userId: number, daysRaw: unknown, now = Date.now()) {
    const days = PERFORMANCE_RANGES.includes(Number(daysRaw) as (typeof PERFORMANCE_RANGES)[number]) ? Number(daysRaw) : 30;
    const dayList = dubaiDays(days, now);
    const start = new Date(dubaiMidnight(now) - (days - 1) * DAY);

    const [ads, daily, catStats, views] = await Promise.all([
      this.db.query(
        `SELECT l.id, l.title, l.status, l.category, coalesce(l.price, 0) AS price, l.view_count AS views,
                length(coalesce(l.description, '')) AS "descLength",
                greatest(1, ceil(extract(epoch FROM (now() - coalesce(l."publishedAt", l."createdAt"))) / 86400)) AS "ageDays",
                (SELECT count(*) FROM listing_images i WHERE i."listingId" = l.id) AS photos,
                (SELECT count(DISTINCT m."senderId") FROM messages m WHERE m."listingId" = l.id AND m."senderId" <> l."userId") AS enquiries,
                (SELECT count(*) FROM messages m WHERE m."listingId" = l.id AND m."senderId" <> l."userId" AND m.content LIKE 'Offer: AED %') AS offers,
                (SELECT count(*) FROM wishlist_items w WHERE w."listingId" = l.id) AS saves
           FROM listings l
          WHERE l."userId" = $1 AND l.status NOT IN ('draft', 'pending_review', 'on_hold')
          ORDER BY l.view_count DESC, l.id DESC
          LIMIT 200`,
        [userId],
      ),
      // New conversations (a buyer's first message on an ad), saves and offers per UAE day.
      this.db.query(
        `SELECT day, sum(enquiries) AS enquiries, sum(saves) AS saves, sum(offers) AS offers FROM (
           SELECT to_char(${dxb('first_at')}, 'YYYY-MM-DD') AS day, 1 AS enquiries, 0 AS saves, 0 AS offers FROM (
             SELECT min(m."createdAt") AS first_at FROM messages m JOIN listings l ON l.id = m."listingId"
              WHERE l."userId" = $1 AND m."senderId" <> l."userId" GROUP BY m."listingId", m."senderId") f
            WHERE first_at >= $2
           UNION ALL
           SELECT to_char(${dxb('w."createdAt"')}, 'YYYY-MM-DD'), 0, 1, 0 FROM wishlist_items w JOIN listings l ON l.id = w."listingId"
            WHERE l."userId" = $1 AND w."createdAt" >= $2
           UNION ALL
           SELECT to_char(${dxb('m."createdAt"')}, 'YYYY-MM-DD'), 0, 0, 1 FROM messages m JOIN listings l ON l.id = m."listingId"
            WHERE l."userId" = $1 AND m."senderId" <> l."userId" AND m.content LIKE 'Offer: AED %' AND m."createdAt" >= $2
         ) x GROUP BY day`,
        [userId, start],
      ),
      // What a typical live ad in each category gets, to compare against.
      this.db.query(
        `SELECT category,
                percentile_cont(0.5) WITHIN GROUP (ORDER BY view_count) AS "medianViews",
                percentile_cont(0.5) WITHIN GROUP (ORDER BY price) FILTER (WHERE price > 0) AS "medianPrice",
                count(*) AS count
           FROM listings WHERE status IN ('active', 'reserved') GROUP BY category`,
      ),
      // Daily views come from the traffic tables, which started on 26 Nov 2026.
      this.traffic.sellerViews(userId, dayList).catch(() => new Map<string, number>()),
    ]);

    const cats = new Map<string, { medianViews: number | null; medianPrice: number | null }>(
      catStats.map((c: Record<string, unknown>) => [
        String(c.category),
        // Too few ads to compare with: leave the comparison out rather than mislead.
        n(c.count) >= 5 ? { medianViews: n(c.medianViews), medianPrice: c.medianPrice == null ? null : n(c.medianPrice) } : { medianViews: null, medianPrice: null },
      ]),
    );

    const rows: AdPerformance[] = ads.map((r: Record<string, unknown>) => {
      const views = n(r.views);
      const ageDays = n(r.ageDays);
      const enquiries = n(r.enquiries);
      const cat = cats.get(String(r.category)) ?? { medianViews: null, medianPrice: null };
      const base = {
        id: n(r.id),
        title: String(r.title ?? ''),
        status: String(r.status ?? ''),
        category: String(r.category ?? ''),
        price: n(r.price),
        photos: n(r.photos),
        descLength: n(r.descLength),
        ageDays,
        views,
        viewsPerDay: Math.round((views / Math.max(1, ageDays)) * 10) / 10,
        enquiries,
        saves: n(r.saves),
        offers: n(r.offers),
        conversion: views >= 10 ? Math.round((enquiries / views) * 1000) / 10 : null,
        categoryMedianViews: cat.medianViews,
        categoryMedianPrice: cat.medianPrice,
      };
      return { ...base, tips: tipsFor(base) };
    });

    const byDay = new Map<string, { enquiries: number; saves: number; offers: number }>(
      daily.map((d: Record<string, unknown>) => [String(d.day), { enquiries: n(d.enquiries), saves: n(d.saves), offers: n(d.offers) }]),
    );
    const series = dayList.map((day) => ({ day, views: views.get(day) ?? 0, ...(byDay.get(day) ?? { enquiries: 0, saves: 0, offers: 0 }) }));
    const live = rows.filter((r) => r.status === 'active' || r.status === 'reserved');
    const totals = {
      liveAds: live.length,
      views: rows.reduce((t, r) => t + r.views, 0),
      enquiries: rows.reduce((t, r) => t + r.enquiries, 0),
      saves: rows.reduce((t, r) => t + r.saves, 0),
      offers: rows.reduce((t, r) => t + r.offers, 0),
      inRange: series.reduce(
        (t, d) => ({ views: t.views + d.views, enquiries: t.enquiries + d.enquiries, saves: t.saves + d.saves, offers: t.offers + d.offers }),
        { views: 0, enquiries: 0, saves: 0, offers: 0 },
      ),
      needsAttention: rows.filter((r) => r.tips.some((t) => t.tone === 'warn')).length,
    };
    return { days, totals, series, ads: rows };
  }
}
