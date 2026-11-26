import { SellerPerformanceService, tipsFor } from './seller-performance.service';

const ad = (over: Record<string, unknown> = {}) =>
  ({ id: 1, title: 'Sofa', status: 'active', category: 'furniture', price: 900, photos: 4, descLength: 200, ageDays: 10, views: 50, viewsPerDay: 5, enquiries: 2, saves: 1, offers: 0, conversion: 4, categoryMedianViews: 40, categoryMedianPrice: 1000, ...over }) as any;

describe('seller performance tips', () => {
  it('has nothing to say about a healthy ad', () => {
    expect(tipsFor(ad())).toEqual([]);
  });
  it('flags missing photos, short text and no price', () => {
    const texts = tipsFor(ad({ photos: 0, descLength: 10, price: 0 })).map((t) => t.text);
    expect(texts.join(' ')).toMatch(/Add photos/);
    expect(texts.join(' ')).toMatch(/longer description/);
    expect(texts.join(' ')).toMatch(/Add a price/);
    expect(tipsFor(ad({ price: 0, category: 'jobs' })).some((t) => /price/i.test(t.text))).toBe(false);
  });
  it('points at price when many look but nobody asks', () => {
    expect(tipsFor(ad({ enquiries: 0, price: 2000 }))[0].text).toMatch(/above the typical AED 1,000/);
    expect(tipsFor(ad({ enquiries: 0, price: 900 }))[0].text).toMatch(/nobody asks yet/);
  });
  it('suggests a bump when views lag similar ads, and republishing when off the site', () => {
    expect(tipsFor(ad({ views: 5, viewsPerDay: 0.5, categoryMedianViews: 40 })).some((t) => t.action === 'bump')).toBe(true);
    expect(tipsFor(ad({ status: 'expired' }))).toEqual([expect.objectContaining({ action: 'republish' })]);
  });
});

describe('SellerPerformanceService', () => {
  it('builds totals, a day series and per-ad rows', async () => {
    const now = Date.parse('2026-11-18T08:00:00Z');
    const db = {
      query: jest
        .fn()
        .mockResolvedValueOnce([
          { id: 1, title: 'Sofa', status: 'active', category: 'furniture', price: '900', views: 50, descLength: 200, ageDays: '10', photos: '4', enquiries: '2', offers: '1', saves: '3' },
          { id: 2, title: 'Old', status: 'expired', category: 'furniture', price: '100', views: 5, descLength: 20, ageDays: '40', photos: '0', enquiries: '0', offers: '0', saves: '0' },
        ])
        .mockResolvedValueOnce([{ day: '2026-11-18', enquiries: '2', saves: '1', offers: '1' }])
        .mockResolvedValueOnce([{ category: 'furniture', medianViews: '40', medianPrice: '1000', count: '12' }]),
    };
    const r = await new SellerPerformanceService(db as any, { sellerViews: async () => new Map([['2026-11-17', 9]]) } as any).forSeller(7, '7', now);
    expect(r.days).toBe(7);
    expect(r.series).toHaveLength(7);
    expect(r.series[6]).toEqual({ day: '2026-11-18', views: 0, enquiries: 2, saves: 1, offers: 1 });
    expect(r.series[5]).toMatchObject({ day: '2026-11-17', views: 9 });
    expect(r.totals.inRange.views).toBe(9);
    expect(r.totals).toMatchObject({ liveAds: 1, views: 55, enquiries: 2, saves: 3, offers: 1, needsAttention: 1 });
    expect(r.ads[0]).toMatchObject({ viewsPerDay: 5, conversion: 4, categoryMedianViews: 40 });
    expect(db.query.mock.calls[0][1]).toEqual([7]);
  });
});
