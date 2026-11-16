import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AdminAnalyticsService, dubaiMidnight } from './admin-analytics.service';
import { clampPage } from './admin-panel.service';

const DAY = 24 * 60 * 60 * 1000;
const LIVE = "('active','reserved')";
const NOT_DELETED = "username NOT LIKE 'deleted-%'";
const dxb = (col: string) => `((${col}) AT TIME ZONE current_setting('TimeZone') AT TIME ZONE 'Asia/Dubai')`;
const abs = (col: string) => `((${col}) AT TIME ZONE current_setting('TimeZone'))`;
const n = (v: unknown) => Number(v ?? 0) || 0;

type Actor = { id: number; role: string };
export type Insight = { tone: 'good' | 'warn' | 'info'; title: string; detail: string; href?: string };

export const QUALITY_TYPES = ['no_photos', 'short_description', 'no_price', 'stale'] as const;
export type QualityType = (typeof QUALITY_TYPES)[number];

// SQL condition per quality problem, over live ads aliased "l".
export const QUALITY_SQL: Record<QualityType, string> = {
  no_photos: 'NOT EXISTS (SELECT 1 FROM listing_images i WHERE i."listingId" = l.id)',
  short_description: "length(trim(coalesce(l.description, ''))) < 40",
  no_price: "(l.price IS NULL OR l.price = 0) AND l.category::text <> 'jobs'",
  stale: `l."createdAt" < now() - interval '30 days' AND NOT EXISTS (SELECT 1 FROM messages m WHERE m."listingId" = l.id AND m."senderId" <> l."userId")`,
};

const NUDGE: Record<QualityType, { title: string; body: (t: string) => string }> = {
  no_photos: { title: 'Add photos to your ad', body: (t) => `"${t}" has no photos. Ads with photos get far more enquiries. Open the ad and add a few clear pictures.` },
  short_description: { title: 'Tell buyers more about your ad', body: (t) => `The description of "${t}" is very short. Add condition, size, age and what is included so buyers can decide quickly.` },
  no_price: { title: 'Add a price to your ad', body: (t) => `"${t}" has no price. Buyers skip ads without one. Add a price, even an approximate one.` },
  stale: { title: 'Refresh your ad', body: (t) => `"${t}" has had no enquiries for a while. A lower price, better photos or a clearer title can help.` },
};

// Monday 00:00 in the UAE, n weeks back (0 = this week).
export function dubaiWeekStart(now: number, weeksBack: number): number {
  const midnight = dubaiMidnight(now);
  const dow = new Date(midnight + 4 * 60 * 60 * 1000).getUTCDay(); // 0 Sunday
  const sinceMonday = (dow + 6) % 7;
  return midnight - sinceMonday * DAY - weeksBack * 7 * DAY;
}

// Log-scale price buckets so AED 50 and AED 5,000,000 fit one chart.
export function priceHistogram(prices: number[], buckets = 12) {
  const vals = prices.filter((p) => p > 0);
  if (!vals.length) return [];
  const lo = Math.log10(Math.min(...vals));
  const hi = Math.log10(Math.max(...vals));
  const step = (hi - lo || 1) / buckets;
  const out = Array.from({ length: buckets }, (_, i) => ({ from: Math.round(10 ** (lo + i * step)), to: Math.round(10 ** (lo + (i + 1) * step)), count: 0 }));
  for (const v of vals) out[Math.min(buckets - 1, Math.floor((Math.log10(v) - lo) / step))].count++;
  return out;
}

@Injectable()
export class AdminInsightsService {
  constructor(
    @InjectDataSource() private db: DataSource,
    private analytics: AdminAnalyticsService,
  ) {}

  async insights(now = Date.now()) {
    const [a7, a30, segments, ratings, reasons, unanswered, unansweredCount, firstEnquiry, zero] = await Promise.all([
      this.analytics.analytics(7, now),
      this.analytics.analytics(30, now),
      this.db.query(`
        WITH u AS (SELECT id FROM users WHERE ${NOT_DELETED}),
        s AS (SELECT DISTINCT "userId" AS id FROM listings),
        b AS (SELECT DISTINCT m."senderId" AS id FROM messages m JOIN listings l ON l.id = m."listingId" WHERE m."senderId" <> l."userId")
        SELECT count(*) FILTER (WHERE s.id IS NOT NULL AND b.id IS NOT NULL) AS both,
               count(*) FILTER (WHERE s.id IS NOT NULL AND b.id IS NULL) AS sellers,
               count(*) FILTER (WHERE s.id IS NULL AND b.id IS NOT NULL) AS buyers,
               count(*) FILTER (WHERE s.id IS NULL AND b.id IS NULL) AS inactive
        FROM u LEFT JOIN s ON s.id = u.id LEFT JOIN b ON b.id = u.id`),
      this.db.query(`SELECT round(rating)::int AS stars, count(*) AS count, (SELECT round(avg(rating), 2) FROM reviews) AS avg FROM reviews GROUP BY 1`),
      this.db.query(`SELECT coalesce(nullif(trim(reason), ''), 'No reason given') AS reason, count(*) AS count FROM moderation_queue GROUP BY 1 ORDER BY 2 DESC LIMIT 8`),
      this.db.query(`${this.unansweredSql()} ORDER BY last_at ASC LIMIT 20`),
      this.db.query(`SELECT count(*) AS count FROM (${this.unansweredSql()}) x`),
      this.db.query(`
        SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM f.first_at - l."createdAt")) AS seconds, count(*) AS count
        FROM listings l JOIN LATERAL (SELECT min(m."createdAt") AS first_at FROM messages m WHERE m."listingId" = l.id AND m."senderId" <> l."userId" AND m."createdAt" >= l."createdAt") f ON f.first_at IS NOT NULL
        WHERE l."createdAt" >= $1`, [new Date(now - 90 * DAY)]),
      this.db.query(`SELECT count(*) AS live, count(*) FILTER (WHERE ${QUALITY_SQL.stale}) AS stale,
                            count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM messages m WHERE m."listingId" = l.id AND m."senderId" <> l."userId")) AS zero
                     FROM listings l WHERE l.status IN ${LIVE}`),
    ]);

    const seg = segments[0] ?? {};
    const z = zero[0] ?? {};
    const out: Insight[] = [];
    const pct = (x: number, of: number) => (of ? Math.round((x / of) * 100) : 0);

    const su = a7.totals.signups;
    if (su.change !== null && su.change !== 0) {
      out.push({ tone: su.change > 0 ? 'good' : 'warn', title: `Sign-ups ${su.change > 0 ? 'up' : 'down'} ${Math.round(Math.abs(su.change))}% this week`, detail: `${su.value} new accounts in the last 7 days, against ${su.previous} the week before.`, href: '/analytics' });
    } else if (su.change === null && su.value) {
      out.push({ tone: 'good', title: `${su.value} new sign-ups this week`, detail: 'There were none the week before.', href: '/analytics' });
    }
    const ads = a7.totals.listings;
    if (ads.change !== null && ads.change !== 0) {
      out.push({ tone: ads.change > 0 ? 'good' : 'warn', title: `New ads ${ads.change > 0 ? 'up' : 'down'} ${Math.round(Math.abs(ads.change))}% this week`, detail: `${ads.value} ads posted in the last 7 days.`, href: '/listings' });
    }
    const cats = a30.categories.filter((c) => c.live >= 3);
    if (cats.length >= 2) {
      const best = [...cats].sort((x, y) => y.enquiriesPerAd - x.enquiriesPerAd)[0];
      const worst = [...cats].sort((x, y) => x.enquiriesPerAd - y.enquiriesPerAd)[0];
      if (best.enquiriesPerAd > 0 && best.key !== worst.key) {
        const ratio = worst.enquiriesPerAd ? Math.round((best.enquiriesPerAd / worst.enquiriesPerAd) * 10) / 10 : null;
        out.push({ tone: 'info', title: `${label(best.key)} gets the most interest`, detail: `${best.enquiriesPerAd} enquiries per live ad in 30 days${ratio ? `, ${ratio}× more than ${label(worst.key)}` : `; ${label(worst.key)} had none`}.`, href: '/analytics' });
      }
    }
    if (a30.response.conversations >= 3) {
      const r = a30.response.replyRate;
      out.push({ tone: r >= 70 ? 'good' : 'warn', title: `Sellers answer ${r}% of new enquiries`, detail: r >= 70 ? `Typical reply time ${a30.response.medianMinutes ?? '–'} min.` : 'Unanswered buyers drift away. Consider reminding slow sellers.', href: '/insights#unanswered' });
    }
    const waiting = n(unansweredCount[0]?.count);
    if (waiting) out.push({ tone: 'warn', title: `${waiting} buyer${waiting === 1 ? '' : 's'} waiting over 24 h`, detail: 'Enquiries the seller has not answered yet. You can nudge the sellers below.', href: '/insights#unanswered' });
    const live = n(z.live);
    if (live) {
      const zeroPct = pct(n(z.zero), live);
      out.push({ tone: zeroPct > 60 ? 'warn' : 'info', title: `${zeroPct}% of live ads have no enquiries yet`, detail: `${n(z.stale)} have been live over 30 days without any. See Ad quality to nudge their sellers.`, href: '/quality?type=stale' });
    }
    const heat = [...a30.heatmap].sort((x, y) => y.count - x.count)[0];
    if (heat) {
      const day = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][heat.dow];
      out.push({ tone: 'info', title: `Busiest time: ${day} around ${String(heat.hour).padStart(2, '0')}:00`, detail: 'Best moment for announcements and featured-ad pushes (UAE time).', href: '/analytics' });
    }
    const em = [...a30.emirates].sort((x, y) => y.live - x.live);
    const emTotal = em.reduce((s, e) => s + e.live, 0);
    if (em[0] && emTotal) out.push({ tone: 'info', title: `${pct(em[0].live, emTotal)}% of live ads are in ${label(em[0].key)}`, detail: em[1] ? `${label(em[1].key)} is next with ${pct(em[1].live, emTotal)}%.` : 'No other emirate has live ads yet.', href: '/analytics' });
    const users = n(seg.both) + n(seg.sellers) + n(seg.buyers) + n(seg.inactive);
    if (users) out.push({ tone: pct(n(seg.inactive), users) > 50 ? 'warn' : 'info', title: `${pct(n(seg.inactive), users)}% of accounts have never posted or messaged`, detail: 'An announcement with a clear first step can activate them.', href: '/announcements' });

    const fe = firstEnquiry[0] ?? {};
    const ratingRows: { stars: number; count: string; avg: string }[] = ratings;
    return {
      insights: out,
      segments: { both: n(seg.both), sellers: n(seg.sellers), buyers: n(seg.buyers), inactive: n(seg.inactive) },
      ratings: { avg: ratingRows[0]?.avg == null ? null : n(ratingRows[0].avg), stars: [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: n(ratingRows.find((r) => r.stars === s)?.count) })) },
      reportReasons: reasons.map((r: any) => ({ reason: r.reason, count: n(r.count) })),
      unanswered: { total: waiting, rows: unanswered.map((u: any) => ({ listingId: n(u.listingId), title: u.title, sellerId: n(u.seller), seller: u.seller_name || u.seller_email, buyer: u.buyer_name || 'Buyer', since: new Date(u.last_at).toISOString() })) },
      firstEnquiryHours: fe.seconds == null ? null : Math.round((n(fe.seconds) / 3600) * 10) / 10,
      liveAds: live,
      zeroEnquiryAds: n(z.zero),
    };
  }

  private unansweredSql() {
    return `
      WITH lb AS (
        SELECT m."listingId", m."senderId" AS buyer, l."userId" AS seller, max(m."createdAt") AS raw_at
        FROM messages m JOIN listings l ON l.id = m."listingId"
        WHERE m."senderId" <> l."userId" GROUP BY 1, 2, 3)
      SELECT lb."listingId", lb.buyer, lb.seller, ${abs('lb.raw_at')} AS last_at, l.title,
             s.display_name AS seller_name, s.email AS seller_email, b.display_name AS buyer_name
      FROM lb JOIN listings l ON l.id = lb."listingId" JOIN users s ON s.id = lb.seller JOIN users b ON b.id = lb.buyer
      WHERE ${abs('lb.raw_at')} < now() - interval '24 hours' AND s.${NOT_DELETED}
        AND NOT EXISTS (SELECT 1 FROM messages r WHERE r."listingId" = lb."listingId" AND r."senderId" = lb.seller AND r."recipientId" = lb.buyer AND r."createdAt" > lb.raw_at)`;
  }

  async cohorts(weeksRaw: unknown, now = Date.now()) {
    const weeks = Math.min(12, Math.max(4, Math.floor(Number(weeksRaw)) || 8));
    const start = new Date(dubaiWeekStart(now, weeks - 1));
    const wk = (col: string) => `date_trunc('week', ${dxb(col)})`;
    const [sizes, active] = await Promise.all([
      this.db.query(`SELECT to_char(${wk('created_at')}, 'YYYY-MM-DD') AS cohort, count(*) AS size FROM users WHERE created_at >= $1 AND ${NOT_DELETED} GROUP BY 1`, [start]),
      this.db.query(`
        WITH u AS (SELECT id, ${wk('created_at')} AS cw FROM users WHERE created_at >= $1 AND ${NOT_DELETED}),
        act AS (
          SELECT "senderId" AS uid, ${wk('"createdAt"')} AS w FROM messages WHERE "createdAt" >= $1
          UNION SELECT "userId", ${wk('"createdAt"')} FROM listings WHERE "createdAt" >= $1
          UNION SELECT "reviewerId", ${wk('"createdAt"')} FROM reviews WHERE "createdAt" >= $1)
        SELECT to_char(u.cw, 'YYYY-MM-DD') AS cohort, round(extract(epoch FROM a.w - u.cw) / 604800)::int AS k, count(DISTINCT u.id) AS count
        FROM u JOIN act a ON a.uid = u.id AND a.w >= u.cw GROUP BY 1, 2`, [start]),
    ]);
    const cohortList = Array.from({ length: weeks }, (_, i) => new Date(dubaiWeekStart(now, weeks - 1 - i) + 4 * 60 * 60 * 1000).toISOString().slice(0, 10));
    const size = new Map<string, number>(sizes.map((r: any) => [r.cohort, n(r.size)]));
    const act = new Map<string, number>(active.map((r: any) => [`${r.cohort}|${r.k}`, n(r.count)]));
    const rows = cohortList.map((c, i) => {
      const s = size.get(c) ?? 0;
      const span = weeks - i;
      return { cohort: c, size: s, weeks: Array.from({ length: span }, (_, k) => ({ k, active: act.get(`${c}|${k}`) ?? 0, pct: s ? Math.round(((act.get(`${c}|${k}`) ?? 0) / s) * 100) : 0 })) };
    });
    // Average retention per week offset, weighted by cohort size.
    const avg = Array.from({ length: weeks }, (_, k) => {
      const rs = rows.filter((r) => r.weeks.length > k && r.size);
      const total = rs.reduce((t, r) => t + r.size, 0);
      return { k, pct: total ? Math.round((rs.reduce((t, r) => t + r.weeks[k].active, 0) / total) * 100) : 0 };
    });
    return { weeks, rows, average: avg };
  }

  async pricing(categoryRaw: unknown, now = Date.now()) {
    const stats = await this.db.query(`
      SELECT l.category::text AS key, count(*) AS count, min(l.price) AS min, max(l.price) AS max, round(avg(l.price)) AS avg,
        percentile_cont(0.25) WITHIN GROUP (ORDER BY l.price) AS p25,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY l.price) AS p50,
        percentile_cont(0.75) WITHIN GROUP (ORDER BY l.price) AS p75
      FROM listings l WHERE l.status IN ${LIVE} AND l.currency = 'AED' AND l.price > 0 GROUP BY 1 ORDER BY 2 DESC`);
    const categories = stats.map((s: any) => ({ key: s.key, count: n(s.count), min: n(s.min), p25: Math.round(n(s.p25)), median: Math.round(n(s.p50)), p75: Math.round(n(s.p75)), max: n(s.max), avg: n(s.avg) }));
    const category = typeof categoryRaw === 'string' && categories.some((c: any) => c.key === categoryRaw) ? categoryRaw : categories[0]?.key ?? null;
    if (!category) return { categories, category: null, histogram: [], byEmirate: [], trend: [] };
    const since = new Date(dubaiWeekStart(now, 11));
    const [prices, byEmirate, trend] = await Promise.all([
      this.db.query(`SELECT l.price FROM listings l WHERE l.status IN ${LIVE} AND l.currency = 'AED' AND l.price > 0 AND l.category::text = $1 LIMIT 5000`, [category]),
      this.db.query(`SELECT l.emirate::text AS key, count(*) AS count, percentile_cont(0.5) WITHIN GROUP (ORDER BY l.price) AS median
                     FROM listings l WHERE l.status IN ${LIVE} AND l.currency = 'AED' AND l.price > 0 AND l.category::text = $1 GROUP BY 1 ORDER BY 3 DESC`, [category]),
      this.db.query(`SELECT to_char(date_trunc('week', ${dxb('l."createdAt"')}), 'YYYY-MM-DD') AS week, count(*) AS count,
                            percentile_cont(0.5) WITHIN GROUP (ORDER BY l.price) AS median
                     FROM listings l WHERE l.currency = 'AED' AND l.price > 0 AND l.category::text = $1 AND l."createdAt" >= $2 GROUP BY 1 ORDER BY 1`, [category, since]),
    ]);
    return {
      categories,
      category,
      histogram: priceHistogram(prices.map((p: any) => n(p.price))),
      byEmirate: byEmirate.map((e: any) => ({ key: e.key, count: n(e.count), median: Math.round(n(e.median)) })),
      trend: trend.map((t: any) => ({ week: t.week, count: n(t.count), median: Math.round(n(t.median)) })),
    };
  }

  async quality(q: { type?: string; page?: unknown; limit?: unknown }) {
    const { page, limit } = clampPage(q.page, q.limit);
    const type: QualityType = QUALITY_TYPES.includes(q.type as QualityType) ? (q.type as QualityType) : 'no_photos';
    const counts = await this.db.query(`SELECT ${QUALITY_TYPES.map((t) => `count(*) FILTER (WHERE ${QUALITY_SQL[t]}) AS ${t}`).join(', ')}, count(*) AS live FROM listings l WHERE l.status IN ${LIVE}`);
    const where = `l.status IN ${LIVE} AND ${QUALITY_SQL[type]}`;
    const [rows, total] = await Promise.all([
      this.db.query(`
        SELECT l.id, l.title, l.category::text AS category, l.price, l.currency, l.view_count AS views, ${abs('l."createdAt"')} AS created,
               length(trim(coalesce(l.description, ''))) AS "descLength",
               (SELECT count(*) FROM listing_images i WHERE i."listingId" = l.id) AS photos,
               u.id AS "sellerId", coalesce(u.display_name, u.username) AS seller, u.email
        FROM listings l JOIN users u ON u.id = l."userId" WHERE ${where}
        ORDER BY l.view_count DESC NULLS LAST, l.id DESC LIMIT $1 OFFSET $2`, [limit, (page - 1) * limit]),
      this.db.query(`SELECT count(*) AS count FROM listings l WHERE ${where}`),
    ]);
    const c = counts[0] ?? {};
    const t = n(total[0]?.count);
    return {
      type,
      counts: { live: n(c.live), ...Object.fromEntries(QUALITY_TYPES.map((k) => [k, n(c[k])])) },
      data: rows.map((r: any) => ({ id: n(r.id), title: r.title, category: r.category, price: r.price, currency: r.currency, views: n(r.views), created: new Date(r.created).toISOString(), descLength: n(r.descLength), photos: n(r.photos), sellerId: n(r.sellerId), seller: r.seller, email: r.email })),
      total: t,
      page,
      limit,
      pages: Math.ceil(t / limit),
    };
  }

  // One notification per selected ad, to its seller, explaining what to fix.
  async nudge(actor: Actor, typeRaw: unknown, idsRaw: unknown) {
    if (!QUALITY_TYPES.includes(typeRaw as QualityType)) throw new BadRequestException(`Type must be one of: ${QUALITY_TYPES.join(', ')}`);
    const type = typeRaw as QualityType;
    const ids = Array.isArray(idsRaw) ? [...new Set(idsRaw.map(Number).filter((x) => Number.isInteger(x) && x > 0))] : [];
    if (!ids.length || ids.length > 100) throw new BadRequestException('Choose 1 to 100 ads.');
    const ads: { id: number; title: string; userId: number }[] = await this.db.query(`SELECT id, title, "userId" FROM listings WHERE id = ANY($1) AND status IN ${LIVE}`, [ids]);
    const msg = NUDGE[type];
    for (const ad of ads) {
      await this.db.query(`INSERT INTO notifications ("userId", title, body, topic, "isRead") VALUES ($1, $2, $3, 'quality', false)`, [ad.userId, msg.title, `${msg.body(ad.title)} /listings/${ad.id}`]);
    }
    await this.db.query(
      `INSERT INTO audit_logs ("userId", action, "tableName", "recordId", "oldValues", "newValues") VALUES ($1, 'quality.nudge', 'listings', 0, NULL, $2)`,
      [actor.id, JSON.stringify({ type, ids: ads.map((a) => a.id) })],
    );
    return { sent: ads.length };
  }

  // Reminder to sellers with buyers waiting over 24 h.
  async nudgeUnanswered(actor: Actor, listingIdsRaw: unknown) {
    const ids = Array.isArray(listingIdsRaw) ? [...new Set(listingIdsRaw.map(Number).filter((x) => Number.isInteger(x) && x > 0))] : [];
    if (!ids.length || ids.length > 100) throw new BadRequestException('Choose 1 to 100 conversations.');
    const rows: { listingId: number; seller: number; title: string }[] = await this.db.query(`SELECT DISTINCT x."listingId", x.seller, x.title FROM (${this.unansweredSql()}) x WHERE x."listingId" = ANY($1)`, [ids]);
    for (const r of rows) {
      await this.db.query(`INSERT INTO notifications ("userId", title, body, topic, "isRead") VALUES ($1, $2, $3, 'quality', false)`, [
        r.seller, 'A buyer is waiting for your reply', `Someone asked about "${r.title}" and has not heard back yet. Reply in Messages to keep the sale. /messages`,
      ]);
    }
    await this.db.query(
      `INSERT INTO audit_logs ("userId", action, "tableName", "recordId", "oldValues", "newValues") VALUES ($1, 'unanswered.nudge', 'messages', 0, NULL, $2)`,
      [actor.id, JSON.stringify({ listingIds: rows.map((r) => r.listingId) })],
    );
    return { sent: rows.length };
  }
}

function label(key: string) {
  return key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()).replace('Abudhabi', 'Abu Dhabi');
}
