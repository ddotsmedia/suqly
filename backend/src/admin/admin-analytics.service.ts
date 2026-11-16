import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { liveMetrics } from './live-metrics';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const DUBAI_OFFSET = 4 * 60 * MINUTE; // UAE has no daylight saving
export const ANALYTICS_RANGES = [7, 30, 90] as const;
const LIVE = "('active','reserved')";

// Timestamps are stored without a zone in the database session's zone; read them as UAE time.
const dxb = (col: string) => `((${col}) AT TIME ZONE current_setting('TimeZone') AT TIME ZONE 'Asia/Dubai')`;
const abs = (col: string) => `((${col}) AT TIME ZONE current_setting('TimeZone'))`;
// A buyer's message: sent by someone other than the ad's owner.
const ENQUIRY = 'm."senderId" <> l."userId"';

export function dubaiMidnight(ms: number): number {
  return Math.floor((ms + DUBAI_OFFSET) / DAY) * DAY - DUBAI_OFFSET;
}

export function dubaiDays(days: number, end: number): string[] {
  const last = dubaiMidnight(end);
  return Array.from({ length: days }, (_, i) => new Date(last - (days - 1 - i) * DAY + DUBAI_OFFSET).toISOString().slice(0, 10));
}

export function pctChange(current: number, previous: number): number | null {
  if (!previous) return current ? null : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

const n = (v: unknown) => Number(v ?? 0) || 0;

@Injectable()
export class AdminAnalyticsService {
  constructor(@InjectDataSource() private db: DataSource) {}

  private byDay(rows: { day: string; count: string }[]) {
    return new Map(rows.map((r) => [r.day, n(r.count)]));
  }

  async live(now = Date.now()) {
    const today = new Date(dubaiMidnight(now));
    const yStart = new Date(today.getTime() - DAY);
    const yNow = new Date(now - DAY);
    const hourAgo = new Date(now - 60 * MINUTE);
    const span = (table: string, col: string) => `
      SELECT count(*) FILTER (WHERE ${col} >= $1) AS today,
             count(*) FILTER (WHERE ${col} >= $2 AND ${col} < $3) AS yesterday
      FROM ${table} WHERE ${col} >= $2`;
    const perMinute = (table: string, col: string) =>
      `SELECT floor(extract(epoch FROM ${abs(col)}) / 60)::bigint AS m, count(*) AS count FROM ${table} WHERE ${col} >= $1 GROUP BY 1`;

    const [signups, listings, messages, reviews, reports, pending, mSignups, mListings, mMessages, feed] = await Promise.all([
      this.db.query(span('users', 'created_at'), [today, yStart, yNow]),
      this.db.query(span('listings', '"createdAt"'), [today, yStart, yNow]),
      this.db.query(span('messages', '"createdAt"'), [today, yStart, yNow]),
      this.db.query(span('reviews', '"createdAt"'), [today, yStart, yNow]),
      this.db.query(span('moderation_queue', '"flaggedAt"'), [today, yStart, yNow]),
      this.db.query(`SELECT count(*) AS count FROM moderation_queue WHERE status = 'pending'`),
      this.db.query(perMinute('users', 'created_at'), [hourAgo]),
      this.db.query(perMinute('listings', '"createdAt"'), [hourAgo]),
      this.db.query(perMinute('messages', '"createdAt"'), [hourAgo]),
      this.feed(),
    ]);
    const pair = (rows: any[]) => ({ today: n(rows[0]?.today), yesterday: n(rows[0]?.yesterday) });
    const minuteMap = (rows: { m: string; count: string }[]) => new Map(rows.map((r) => [Number(r.m), n(r.count)]));
    const [ms, ml, mm] = [minuteMap(mSignups), minuteMap(mListings), minuteMap(mMessages)];

    const traffic = liveMetrics.snapshot(60);
    const activity = traffic.series.map((s) => {
      const k = Math.floor(new Date(s.minute).getTime() / MINUTE);
      return { ...s, signups: ms.get(k) ?? 0, listings: ml.get(k) ?? 0, messages: mm.get(k) ?? 0 };
    });
    return {
      at: new Date(now).toISOString(),
      today: { signups: pair(signups), listings: pair(listings), messages: pair(messages), reviews: pair(reviews), reports: pair(reports) },
      pendingReports: n(pending[0]?.count),
      traffic: { ...traffic, series: undefined },
      activity,
      feed,
    };
  }

  // Latest marketplace events. Message text is never read here.
  private async feed() {
    const who = (alias: string) => `coalesce(${alias}.display_name, ${alias}.username)`;
    const rows: any[] = await this.db.query(`
      SELECT * FROM (
        (SELECT 'signup' AS type, u.id, ${abs('u.created_at')} AS at, ${who('u')} AS title, u.email AS detail, u.id AS ref
           FROM users u ORDER BY u.created_at DESC LIMIT 15)
        UNION ALL
        (SELECT 'listing', l.id, ${abs('l."createdAt"')}, l.title,
                l.category::text || ' · ' || l.currency || ' ' || to_char(l.price, 'FM999,999,999') || ' · by ' || ${who('u')}, l.id
           FROM listings l JOIN users u ON u.id = l."userId" ORDER BY l."createdAt" DESC LIMIT 15)
        UNION ALL
        (SELECT 'message', m.id, ${abs('m."createdAt"')}, ${who('s')}, l.title, l.id
           FROM messages m JOIN users s ON s.id = m."senderId" JOIN listings l ON l.id = m."listingId" ORDER BY m."createdAt" DESC LIMIT 15)
        UNION ALL
        (SELECT 'review', r.id, ${abs('r."createdAt"')}, ${who('u')}, trim(to_char(r.rating, 'FM9.9')) || '★ · ' || l.title, l.id
           FROM reviews r JOIN users u ON u.id = r."reviewerId" JOIN listings l ON l.id = r."listingId" ORDER BY r."createdAt" DESC LIMIT 15)
        UNION ALL
        (SELECT 'report', q.id, ${abs('q."flaggedAt"')}, l.title, q.reason, l.id
           FROM moderation_queue q JOIN listings l ON l.id = q."listingId" ORDER BY q."flaggedAt" DESC LIMIT 15)
        UNION ALL
        (SELECT 'admin', a.id, ${abs('a.timestamp')}, coalesce(u.display_name, u.email, 'Server'),
                a.action || ' · ' || a."tableName" || ' #' || coalesce(a."recordId"::text, ''), a."recordId"::int
           FROM audit_logs a LEFT JOIN users u ON u.id = a."userId" ORDER BY a.timestamp DESC LIMIT 15)
      ) e ORDER BY at DESC LIMIT 30`);
    return rows.map((r) => ({ type: r.type, id: n(r.id), at: new Date(r.at).toISOString(), title: r.title ?? '', detail: r.detail ?? '', ref: r.ref == null ? null : n(r.ref) }));
  }

  // Everything the Overview page shows, in one request.
  async dashboard(now = Date.now()) {
    const days = 28;
    const dayList = dubaiDays(days, now);
    const start = new Date(dubaiMidnight(now) - (days - 1) * DAY);
    const d30 = new Date(now - 30 * DAY);
    const dbStart = Date.now();
    await this.db.query('SELECT 1');
    const dbMs = Date.now() - dbStart;

    const [a, live, reportsDaily, revenueDaily, totals, health, moderation] = await Promise.all([
      this.analytics(30, now),
      this.live(now),
      this.db.query(`SELECT to_char(${dxb('"flaggedAt"')}, 'YYYY-MM-DD') AS day, count(*) AS count FROM moderation_queue WHERE "flaggedAt" >= $1 GROUP BY 1`, [start]),
      this.db.query(`SELECT to_char(${dxb('"createdAt"')}, 'YYYY-MM-DD') AS day, coalesce(sum(amount), 0) AS count FROM transactions WHERE status = 'completed' AND "createdAt" >= $1 GROUP BY 1`, [start]),
      this.db.query(`
        SELECT (SELECT count(*) FROM users WHERE username NOT LIKE 'deleted-%') AS users,
               (SELECT count(*) FROM listings WHERE status IN ${LIVE}) AS "liveAds",
               (SELECT count(*) FROM listings) AS ads,
               (SELECT coalesce(sum(view_count), 0) FROM listings) AS views,
               (SELECT count(*) FROM messages) AS messages,
               (SELECT count(*) FROM featured_listings WHERE "isActive" AND "expiresAt" > now()) AS featured`),
      this.db.query(`
        SELECT (SELECT count(*) FROM users WHERE username NOT LIKE 'deleted-%' AND (email_verified OR phone_verified)) AS verified,
               (SELECT count(*) FROM users WHERE username NOT LIKE 'deleted-%' AND EXISTS (SELECT 1 FROM listings l WHERE l."userId" = users.id AND l.status IN ${LIVE})) AS sellers,
               (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM "reviewedAt" - "flaggedAt"))
                  FROM moderation_queue WHERE "reviewedAt" IS NOT NULL AND "flaggedAt" >= $1) AS "resolveSeconds"`, [d30]),
      this.db.query(`
        SELECT count(*) FILTER (WHERE status = 'pending') AS pending,
               count(*) FILTER (WHERE appeal_status = 'pending') AS appeals,
               min(${abs('"flaggedAt"')}) FILTER (WHERE status = 'pending') AS "oldestPending",
               count(*) FILTER (WHERE "reviewedAt" >= $1) AS "resolved7"
        FROM moderation_queue`, [new Date(now - 7 * DAY)]),
    ]);

    const series = a.series.slice(-days);
    const rMap = this.byDay(reportsDaily);
    const vMap = this.byDay(revenueDaily);
    const spark = dayList.map((day, i) => ({
      day,
      signups: series[i]?.signups ?? 0,
      listings: series[i]?.listings ?? 0,
      messages: series[i]?.messages ?? 0,
      activeUsers: series[i]?.activeUsers ?? 0,
      reports: rMap.get(day) ?? 0,
      revenue: vMap.get(day) ?? 0,
    }));
    const week = (k: keyof (typeof spark)[number]) => {
      const sum = (rows: typeof spark) => rows.reduce((t, r) => t + Number(r[k]), 0);
      const value = sum(spark.slice(-7));
      const previous = sum(spark.slice(-14, -7));
      return { value, previous, change: pctChange(value, previous) };
    };
    const t = totals[0] ?? {};
    const h = health[0] ?? {};
    const m = moderation[0] ?? {};
    const users = n(t.users);
    return {
      at: new Date(now).toISOString(),
      totals: { users, liveAds: n(t.liveAds), ads: n(t.ads), views: n(t.views), messages: n(t.messages), featured: n(t.featured) },
      week: { signups: week('signups'), listings: week('listings'), messages: week('messages'), activeUsers: week('activeUsers'), reports: week('reports'), revenue: week('revenue') },
      spark,
      health: {
        replyRate: a.response.replyRate,
        medianReplyMinutes: a.response.medianMinutes,
        verifiedRate: users ? Math.round((n(h.verified) / users) * 1000) / 10 : 0,
        liveRate: n(t.ads) ? Math.round((n(t.liveAds) / n(t.ads)) * 1000) / 10 : 0,
        sellerRate: users ? Math.round((n(h.sellers) / users) * 1000) / 10 : 0,
        resolveHours: h.resolveSeconds == null ? null : Math.round((n(h.resolveSeconds) / 3600) * 10) / 10,
      },
      moderation: {
        pending: n(m.pending),
        appeals: n(m.appeals),
        oldestPending: m.oldestPending ? new Date(m.oldestPending).toISOString() : null,
        resolved7: n(m.resolved7),
      },
      categories: a.categories,
      emirates: a.emirates,
      funnel: a.funnel,
      topSellers: a.topSellers.slice(0, 5),
      topListings: a.topListings.slice(0, 5),
      heatmap: a.heatmap,
      today: live.today,
      traffic: live.traffic,
      feed: live.feed.filter((f) => f.type !== 'admin').slice(0, 8),
      dbMs,
    };
  }

  async analytics(daysRaw: unknown, now = Date.now()) {
    const days = ANALYTICS_RANGES.includes(Number(daysRaw) as any) ? Number(daysRaw) : 30;
    const dayList = dubaiDays(days, now);
    const start = new Date(dubaiMidnight(now) - (days - 1) * DAY);
    const prev = new Date(start.getTime() - days * DAY);

    const totalsSql = (from: string, to: string) => `
      SELECT
        (SELECT count(*) FROM users WHERE created_at >= ${from} AND created_at < ${to}) AS signups,
        (SELECT count(*) FROM listings WHERE "createdAt" >= ${from} AND "createdAt" < ${to}) AS listings,
        (SELECT count(*) FROM messages WHERE "createdAt" >= ${from} AND "createdAt" < ${to}) AS messages,
        (SELECT count(*) FROM reviews WHERE "createdAt" >= ${from} AND "createdAt" < ${to}) AS reviews,
        (SELECT count(*) FROM moderation_queue WHERE "flaggedAt" >= ${from} AND "flaggedAt" < ${to}) AS reports,
        (SELECT count(*) FROM transactions WHERE status = 'completed' AND "createdAt" >= ${from} AND "createdAt" < ${to}) AS sales,
        (SELECT coalesce(sum(amount), 0) FROM transactions WHERE status = 'completed' AND "createdAt" >= ${from} AND "createdAt" < ${to}) AS revenue,
        (SELECT count(DISTINCT (m."listingId", m."senderId")) FROM messages m JOIN listings l ON l.id = m."listingId"
           WHERE ${ENQUIRY} AND m."createdAt" >= ${from} AND m."createdAt" < ${to}) AS conversations,
        (SELECT count(DISTINCT uid) FROM (
           SELECT "senderId" AS uid FROM messages WHERE "createdAt" >= ${from} AND "createdAt" < ${to}
           UNION SELECT "userId" FROM listings WHERE "createdAt" >= ${from} AND "createdAt" < ${to}
           UNION SELECT "reviewerId" FROM reviews WHERE "createdAt" >= ${from} AND "createdAt" < ${to}) a) AS "activeUsers"`;
    const dayCount = (table: string, col: string) =>
      `SELECT to_char(${dxb(col)}, 'YYYY-MM-DD') AS day, count(*) AS count FROM ${table} WHERE ${col} >= $1 GROUP BY 1`;

    const end = new Date(now + MINUTE);
    const [cur, before, sSignups, sListings, sMessages, sActive, funnel, response, cats, catEnq, emirates, emEnq, topListings, topSellers, heat] = await Promise.all([
      this.db.query(totalsSql('$1', '$2'), [start, end]),
      this.db.query(totalsSql('$1', '$2'), [prev, start]),
      this.db.query(dayCount('users', 'created_at'), [start]),
      this.db.query(dayCount('listings', '"createdAt"'), [start]),
      this.db.query(dayCount('messages', '"createdAt"'), [start]),
      this.db.query(`
        SELECT day, count(DISTINCT uid) AS count FROM (
          SELECT to_char(${dxb('"createdAt"')}, 'YYYY-MM-DD') AS day, "senderId" AS uid FROM messages WHERE "createdAt" >= $1
          UNION ALL SELECT to_char(${dxb('"createdAt"')}, 'YYYY-MM-DD'), "userId" FROM listings WHERE "createdAt" >= $1
          UNION ALL SELECT to_char(${dxb('"createdAt"')}, 'YYYY-MM-DD'), "reviewerId" FROM reviews WHERE "createdAt" >= $1
        ) a GROUP BY day`, [start]),
      this.db.query(`
        SELECT count(*) AS registered,
          count(*) FILTER (WHERE u.email_verified OR u.phone_verified) AS verified,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM listings l WHERE l."userId" = u.id)) AS posted,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM messages m JOIN listings l ON l.id = m."listingId" WHERE l."userId" = u.id AND m."senderId" <> u.id)) AS enquired,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM messages m JOIN listings l ON l.id = m."listingId" WHERE m."senderId" = u.id AND l."userId" <> u.id)) AS contacted,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM reviews r WHERE r."reviewerId" = u.id)) AS reviewed
        FROM users u WHERE u.created_at >= $1`, [start]),
      this.db.query(`
        WITH firsts AS (
          SELECT m."listingId", m."senderId" AS buyer, l."userId" AS seller, min(m."createdAt") AS started
          FROM messages m JOIN listings l ON l.id = m."listingId"
          WHERE ${ENQUIRY}
          GROUP BY 1, 2, 3 HAVING min(m."createdAt") >= $1
        ), replies AS (
          SELECT f.started, (SELECT min(r."createdAt") FROM messages r
                             WHERE r."listingId" = f."listingId" AND r."senderId" = f.seller AND r."recipientId" = f.buyer AND r."createdAt" >= f.started) AS replied
          FROM firsts f
        )
        SELECT count(*) AS conversations, count(replied) AS replied,
          count(*) FILTER (WHERE replied - started <= interval '1 hour') AS "withinHour",
          percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM replied - started)) FILTER (WHERE replied IS NOT NULL) AS "medianSeconds"
        FROM replies`, [start]),
      this.db.query(`
        SELECT l.category::text AS key,
          count(*) FILTER (WHERE l."createdAt" >= $1) AS "newListings",
          count(*) FILTER (WHERE l.status IN ${LIVE}) AS live,
          coalesce(sum(l.view_count) FILTER (WHERE l.status IN ${LIVE}), 0) AS views,
          round(avg(l.price) FILTER (WHERE l.status IN ${LIVE} AND l.currency = 'AED' AND l.price > 0)) AS "avgPrice"
        FROM listings l GROUP BY 1`, [start]),
      this.db.query(`SELECT l.category::text AS key, count(*) AS count FROM messages m JOIN listings l ON l.id = m."listingId"
                     WHERE m."createdAt" >= $1 AND ${ENQUIRY} GROUP BY 1`, [start]),
      this.db.query(`
        SELECT l.emirate::text AS key,
          count(*) FILTER (WHERE l."createdAt" >= $1) AS "newListings",
          count(*) FILTER (WHERE l.status IN ${LIVE}) AS live,
          coalesce(sum(l.view_count) FILTER (WHERE l.status IN ${LIVE}), 0) AS views,
          round(avg(l.price) FILTER (WHERE l.status IN ${LIVE} AND l.currency = 'AED' AND l.price > 0)) AS "avgPrice"
        FROM listings l GROUP BY 1`, [start]),
      this.db.query(`SELECT l.emirate::text AS key, count(*) AS count FROM messages m JOIN listings l ON l.id = m."listingId"
                     WHERE m."createdAt" >= $1 AND ${ENQUIRY} GROUP BY 1`, [start]),
      this.db.query(`
        SELECT l.id, l.title, l.category::text AS category, l.price, l.currency, l.view_count AS views,
          (SELECT count(*) FROM messages m WHERE m."listingId" = l.id AND ${ENQUIRY} AND m."createdAt" >= $1) AS enquiries
        FROM listings l WHERE l.status IN ${LIVE}
        ORDER BY l.view_count DESC NULLS LAST, l.id DESC LIMIT 10`, [start]),
      this.db.query(`
        SELECT u.id, coalesce(u.display_name, u.username) AS name, u.email,
          count(m.id) AS enquiries, count(DISTINCT m."senderId") AS buyers,
          (SELECT count(*) FROM listings x WHERE x."userId" = u.id AND x.status IN ${LIVE}) AS live,
          (SELECT round(avg(r.rating), 1) FROM reviews r WHERE r."sellerId" = u.id) AS rating
        FROM messages m JOIN listings l ON l.id = m."listingId" JOIN users u ON u.id = l."userId"
        WHERE m."createdAt" >= $1 AND ${ENQUIRY}
        GROUP BY u.id ORDER BY enquiries DESC, u.id LIMIT 10`, [start]),
      this.db.query(`
        SELECT extract(isodow FROM t)::int AS dow, extract(hour FROM t)::int AS hour, count(*) AS count FROM (
          SELECT ${dxb('"createdAt"')} AS t FROM messages WHERE "createdAt" >= $1
          UNION ALL SELECT ${dxb('"createdAt"')} FROM listings WHERE "createdAt" >= $1
          UNION ALL SELECT ${dxb('created_at')} FROM users WHERE created_at >= $1
        ) a GROUP BY 1, 2`, [start]),
    ]);

    const metrics = ['signups', 'listings', 'messages', 'reviews', 'reports', 'sales', 'revenue', 'conversations', 'activeUsers'] as const;
    const totals = Object.fromEntries(metrics.map((k) => {
      const value = n(cur[0]?.[k]);
      const previous = n(before[0]?.[k]);
      return [k, { value, previous, change: pctChange(value, previous) }];
    }));

    const [a, b, c, d] = [this.byDay(sSignups), this.byDay(sListings), this.byDay(sMessages), this.byDay(sActive)];
    const series = dayList.map((day) => ({ day, signups: a.get(day) ?? 0, listings: b.get(day) ?? 0, messages: c.get(day) ?? 0, activeUsers: d.get(day) ?? 0 }));

    const breakdown = (rows: any[], enq: any[]) => {
      const e = new Map(enq.map((r) => [r.key, n(r.count)]));
      return rows
        .map((r) => {
          const live = n(r.live);
          const enquiries = e.get(r.key) ?? 0;
          return { key: r.key ?? 'unknown', newListings: n(r.newListings), live, views: n(r.views), avgPrice: r.avgPrice == null ? null : n(r.avgPrice), enquiries, enquiriesPerAd: live ? Math.round((enquiries / live) * 10) / 10 : 0 };
        })
        .sort((x, y) => y.live - x.live || y.newListings - x.newListings);
    };

    const f = funnel[0] ?? {};
    const r = response[0] ?? {};
    const conversations = n(r.conversations);
    return {
      days,
      from: start.toISOString(),
      totals,
      series,
      verified: n(f.verified),
      funnel: {
        seller: [
          { step: 'Signed up', count: n(f.registered) },
          { step: 'Posted an ad', count: n(f.posted) },
          { step: 'Got a buyer enquiry', count: n(f.enquired) },
        ],
        buyer: [
          { step: 'Signed up', count: n(f.registered) },
          { step: 'Messaged a seller', count: n(f.contacted) },
          { step: 'Left a review', count: n(f.reviewed) },
        ],
      },
      response: {
        conversations,
        replied: n(r.replied),
        replyRate: conversations ? Math.round((n(r.replied) / conversations) * 1000) / 10 : 0,
        withinHourRate: conversations ? Math.round((n(r.withinHour) / conversations) * 1000) / 10 : 0,
        medianMinutes: r.medianSeconds == null ? null : Math.round(n(r.medianSeconds) / 60),
      },
      categories: breakdown(cats, catEnq),
      emirates: breakdown(emirates, emEnq),
      topListings: topListings.map((l: any) => ({ id: n(l.id), title: l.title, category: l.category, price: l.price, currency: l.currency, views: n(l.views), enquiries: n(l.enquiries) })),
      topSellers: topSellers.map((s: any) => ({ id: n(s.id), name: s.name, email: s.email, enquiries: n(s.enquiries), buyers: n(s.buyers), live: n(s.live), rating: s.rating == null ? null : n(s.rating) })),
      heatmap: heat.map((h: any) => ({ dow: n(h.dow), hour: n(h.hour), count: n(h.count) })),
    };
  }
}
