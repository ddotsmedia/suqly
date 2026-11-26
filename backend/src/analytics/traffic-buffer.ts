// Counts traffic in memory between database writes. One instance per API process.
export const dubaiDay = (at: number): string => new Date(at).toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });

type DayTotals = { pageViews: number; apiRequests: number; apiErrors: number };
export type TrafficFlush = {
  totals: Array<{ day: string } & DayTotals & { visitors: number }>;
  pages: Array<{ day: string; path: string; views: number }>;
  listings: Array<{ day: string; listingId: number; views: number }>;
};

const MAX_KEYS = 50_000; // a flood of odd paths or ids cannot grow memory without limit

export class TrafficBuffer {
  private totals = new Map<string, DayTotals>();
  private pages = new Map<string, number>(); // `${day}|${path}`
  private listings = new Map<string, number>(); // `${day}|${id}`
  private visitorDay = '';
  private visitorKeys = new Set<string>();

  constructor(private now: () => number = Date.now) {}

  private dayTotals(day: string): DayTotals {
    let t = this.totals.get(day);
    if (!t) {
      t = { pageViews: 0, apiRequests: 0, apiErrors: 0 };
      this.totals.set(day, t);
    }
    return t;
  }

  private bump(map: Map<string, number>, key: string) {
    if (!map.has(key) && map.size >= MAX_KEYS) return;
    map.set(key, (map.get(key) ?? 0) + 1);
  }

  request(status: number) {
    const t = this.dayTotals(dubaiDay(this.now()));
    t.apiRequests++;
    if (status >= 500) t.apiErrors++;
  }

  pageView(path: string) {
    const day = dubaiDay(this.now());
    this.dayTotals(day).pageViews++;
    this.bump(this.pages, `${day}|${path}`);
  }

  // `key` is already an anonymous daily-salted hash; it is only kept in memory for today.
  visitor(key: string) {
    const day = dubaiDay(this.now());
    if (day !== this.visitorDay) {
      this.visitorDay = day;
      this.visitorKeys.clear();
    }
    if (this.visitorKeys.size < MAX_KEYS * 4) this.visitorKeys.add(key);
  }

  listingView(id: number) {
    if (!Number.isInteger(id) || id <= 0) return;
    this.bump(this.listings, `${dubaiDay(this.now())}|${id}`);
  }

  // Hands over everything counted so far and starts again. Visitors are a running count for
  // today (written as "at least this many"), so they are not reset here.
  take(): TrafficFlush {
    const today = dubaiDay(this.now());
    const days = new Set([...this.totals.keys()]);
    if (this.visitorDay === today && this.visitorKeys.size) days.add(today);
    const out: TrafficFlush = {
      totals: [...days].map((day) => ({
        day,
        ...(this.totals.get(day) ?? { pageViews: 0, apiRequests: 0, apiErrors: 0 }),
        visitors: day === this.visitorDay ? this.visitorKeys.size : 0,
      })),
      pages: [...this.pages].map(([k, views]) => {
        const i = k.indexOf('|');
        return { day: k.slice(0, i), path: k.slice(i + 1), views };
      }),
      listings: [...this.listings].map(([k, views]) => {
        const [day, id] = k.split('|');
        return { day, listingId: Number(id), views };
      }),
    };
    this.totals.clear();
    this.pages.clear();
    this.listings.clear();
    return out;
  }

  // Put counts back after a failed write so they are not lost.
  restore(f: TrafficFlush) {
    for (const t of f.totals) {
      const d = this.dayTotals(t.day);
      d.pageViews += t.pageViews;
      d.apiRequests += t.apiRequests;
      d.apiErrors += t.apiErrors;
    }
    for (const p of f.pages) this.pages.set(`${p.day}|${p.path}`, (this.pages.get(`${p.day}|${p.path}`) ?? 0) + p.views);
    for (const l of f.listings) this.listings.set(`${l.day}|${l.listingId}`, (this.listings.get(`${l.day}|${l.listingId}`) ?? 0) + l.views);
  }
}

export const trafficBuffer = new TrafficBuffer();
