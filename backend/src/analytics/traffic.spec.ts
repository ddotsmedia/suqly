import { TrafficBuffer, dubaiDay } from './traffic-buffer';
import { TrafficService } from './traffic.service';

describe('TrafficBuffer', () => {
  it('counts per UAE day and hands everything over once', () => {
    let now = Date.parse('2026-11-26T19:30:00Z'); // 23:30 in Dubai
    const b = new TrafficBuffer(() => now);
    b.pageView('/listings/:id');
    b.pageView('/listings/:id');
    b.request(200);
    b.request(502);
    b.listingView(5);
    b.visitor('a');
    b.visitor('a');
    b.visitor('b');
    now += 60 * 60_000; // 00:30 next day in Dubai
    b.pageView('/');
    b.listingView(5);
    const f = b.take();
    expect(f.totals.find((t) => t.day === '2026-11-26')).toMatchObject({ pageViews: 2, apiRequests: 2, apiErrors: 1 });
    expect(f.totals.find((t) => t.day === '2026-11-27')).toMatchObject({ pageViews: 1 });
    expect(f.pages).toContainEqual({ day: '2026-11-26', path: '/listings/:id', views: 2 });
    expect(f.listings).toEqual([{ day: '2026-11-26', listingId: 5, views: 1 }, { day: '2026-11-27', listingId: 5, views: 1 }]);
    expect(b.take().pages).toEqual([]);
  });

  it("keeps today's distinct visitors and restores counts after a failed write", () => {
    const now = Date.parse('2026-11-26T10:00:00Z');
    const b = new TrafficBuffer(() => now);
    b.visitor('x');
    b.visitor('y');
    b.pageView('/');
    const f = b.take();
    expect(f.totals[0]).toMatchObject({ day: '2026-11-26', visitors: 2, pageViews: 1 });
    b.restore(f);
    b.visitor('x');
    expect(b.take().totals[0]).toMatchObject({ visitors: 2, pageViews: 1 });
    b.listingView(-1);
    expect(b.take().listings).toEqual([]);
  });

  it('uses the UAE calendar day and fixed ranges', () => {
    expect(dubaiDay(Date.parse('2026-11-26T20:30:00Z'))).toBe('2026-11-27');
    expect(TrafficService.rangeDays('90')).toBe(90);
    expect(TrafficService.rangeDays('12')).toBe(30);
    expect(TrafficService.dayList(3, Date.parse('2026-11-26T10:00:00Z'))).toEqual(['2026-11-24', '2026-11-25', '2026-11-26']);
  });

  it('writes, and puts counts back when the database write fails', async () => {
    const b = new TrafficBuffer(() => Date.parse('2026-11-26T10:00:00Z'));
    const db = { transaction: jest.fn().mockRejectedValueOnce(new Error('db down')), query: jest.fn().mockResolvedValue([]) };
    const s = new TrafficService(db as any, b);
    b.pageView('/sell');
    await s.flush();
    expect(b.take().pages).toEqual([{ day: '2026-11-26', path: '/sell', views: 1 }]);
  });
});
