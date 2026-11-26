import { BeforeApplicationShutdown, Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { dubaiDay, trafficBuffer, TrafficBuffer, TrafficFlush } from './traffic-buffer';

export const TRAFFIC_RANGES = [7, 30, 90, 365] as const;
const KEEP_DAYS = 400;
const DAY = 86_400_000;

// Writes the in-memory traffic counts to the daily tables every 5 minutes and on shutdown,
// and answers the history questions for the admin panel and seller pages.
@Injectable()
export class TrafficService implements BeforeApplicationShutdown {
  private readonly log = new Logger(TrafficService.name);
  private lastPrune = '';

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly buffer: TrafficBuffer = trafficBuffer,
  ) {}

  @Interval(5 * 60_000)
  async flush(): Promise<void> {
    const f = this.buffer.take();
    if (!f.totals.length && !f.pages.length && !f.listings.length) return;
    try {
      await this.write(f);
    } catch (e) {
      this.buffer.restore(f);
      this.log.warn(`Traffic write failed, will retry: ${(e as Error).message}`);
    }
    await this.prune();
  }

  // Before the database connection closes on shutdown.
  async beforeApplicationShutdown() {
    await this.flush().catch(() => undefined);
  }

  private async write(f: TrafficFlush) {
    await this.db.transaction(async (m) => {
      for (const t of f.totals) {
        await m.query(
          `INSERT INTO traffic_days (day, page_views, visitors, api_requests, api_errors) VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (day) DO UPDATE SET page_views = traffic_days.page_views + EXCLUDED.page_views,
             visitors = GREATEST(traffic_days.visitors, EXCLUDED.visitors),
             api_requests = traffic_days.api_requests + EXCLUDED.api_requests,
             api_errors = traffic_days.api_errors + EXCLUDED.api_errors`,
          [t.day, t.pageViews, t.visitors, t.apiRequests, t.apiErrors],
        );
      }
      // Batched with unnest so a busy period is a handful of statements, not one per row.
      if (f.pages.length) {
        await m.query(
          `INSERT INTO traffic_pages (day, path, views) SELECT * FROM unnest($1::date[], $2::varchar[], $3::int[])
           ON CONFLICT (day, path) DO UPDATE SET views = traffic_pages.views + EXCLUDED.views`,
          [f.pages.map((p) => p.day), f.pages.map((p) => p.path), f.pages.map((p) => p.views)],
        );
      }
      if (f.listings.length) {
        // Only ads that still exist; a deleted ad's late views are dropped.
        await m.query(
          `INSERT INTO listing_view_days (listing_id, day, views)
           SELECT v.id, v.day, v.views FROM unnest($1::int[], $2::date[], $3::int[]) AS v(id, day, views)
           WHERE EXISTS (SELECT 1 FROM listings l WHERE l.id = v.id)
           ON CONFLICT (listing_id, day) DO UPDATE SET views = listing_view_days.views + EXCLUDED.views`,
          [f.listings.map((l) => l.listingId), f.listings.map((l) => l.day), f.listings.map((l) => l.views)],
        );
      }
    });
  }

  // Once a day, drop rows older than ~13 months so the tables stay small.
  private async prune() {
    const today = dubaiDay(Date.now());
    if (this.lastPrune === today) return;
    this.lastPrune = today;
    const cutoff = dubaiDay(Date.now() - KEEP_DAYS * DAY);
    await this.db.query('DELETE FROM traffic_pages WHERE day < $1', [cutoff]).catch(() => undefined);
    await this.db.query('DELETE FROM listing_view_days WHERE day < $1', [cutoff]).catch(() => undefined);
    await this.db.query('DELETE FROM traffic_days WHERE day < $1', [cutoff]).catch(() => undefined);
  }

  static rangeDays(raw: unknown): number {
    const n = Number(raw);
    return (TRAFFIC_RANGES as readonly number[]).includes(n) ? n : 30;
  }

  static dayList(days: number, now = Date.now()): string[] {
    return Array.from({ length: days }, (_, i) => dubaiDay(now - (days - 1 - i) * DAY));
  }

  async history(rawDays: unknown) {
    const days = TrafficService.rangeDays(rawDays);
    const list = TrafficService.dayList(days);
    const from = list[0];
    const prevFrom = dubaiDay(Date.parse(`${from}T12:00:00+04:00`) - days * DAY);
    const [rows, pages, listings, prev] = await Promise.all([
      this.db.query(`SELECT to_char(day, 'YYYY-MM-DD') AS day, page_views, visitors, api_requests, api_errors FROM traffic_days WHERE day >= $1`, [from]),
      this.db.query(`SELECT path, sum(views)::int AS views FROM traffic_pages WHERE day >= $1 GROUP BY path ORDER BY views DESC LIMIT 15`, [from]),
      this.db.query(
        `SELECT v.listing_id AS id, l.title, l.category, sum(v.views)::int AS views FROM listing_view_days v JOIN listings l ON l.id = v.listing_id
          WHERE v.day >= $1 GROUP BY v.listing_id, l.title, l.category ORDER BY views DESC LIMIT 10`,
        [from],
      ),
      this.db.query(`SELECT coalesce(sum(page_views), 0)::int AS page_views, coalesce(sum(visitors), 0)::int AS visitors FROM traffic_days WHERE day >= $1 AND day < $2`, [prevFrom, from]),
    ]);
    const byDay = new Map<string, Record<string, unknown>>(rows.map((r: Record<string, unknown>) => [String(r.day), r]));
    const series = list.map((day) => {
      const r = byDay.get(day);
      return { day, pageViews: Number(r?.page_views ?? 0), visitors: Number(r?.visitors ?? 0), apiRequests: Number(r?.api_requests ?? 0), apiErrors: Number(r?.api_errors ?? 0) };
    });
    const sum = (k: 'pageViews' | 'visitors') => series.reduce((n, s) => n + s[k], 0);
    return {
      days,
      since: rows.length ? rows.map((r: Record<string, unknown>) => String(r.day)).sort()[0] : null,
      totals: {
        pageViews: { value: sum('pageViews'), previous: Number(prev[0]?.page_views ?? 0) },
        visitors: { value: sum('visitors'), previous: Number(prev[0]?.visitors ?? 0) },
      },
      series,
      topPages: pages.map((p: Record<string, unknown>) => ({ path: String(p.path), views: Number(p.views) })),
      topListings: listings.map((l: Record<string, unknown>) => ({ id: Number(l.id), title: String(l.title), category: String(l.category), views: Number(l.views) })),
    };
  }

  // Views per day for one seller's ads, for their performance page.
  async sellerViews(userId: number, list: string[]): Promise<Map<string, number>> {
    const rows = await this.db.query(
      `SELECT to_char(v.day, 'YYYY-MM-DD') AS day, sum(v.views)::int AS views FROM listing_view_days v
         JOIN listings l ON l.id = v.listing_id WHERE l."userId" = $1 AND v.day >= $2 GROUP BY v.day`,
      [userId, list[0]],
    );
    return new Map(rows.map((r: Record<string, unknown>) => [String(r.day), Number(r.views)]));
  }
}
