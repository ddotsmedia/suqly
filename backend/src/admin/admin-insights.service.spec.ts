import { BadRequestException } from '@nestjs/common';
import { AdminInsightsService, dubaiWeekStart, priceHistogram, QUALITY_SQL, QUALITY_TYPES } from './admin-insights.service';

describe('insights helpers', () => {
  it('finds Monday 00:00 UAE time', () => {
    // Tue 17 Nov 2026 01:00 in Dubai = Mon 16 Nov 21:00 UTC
    const now = Date.UTC(2026, 10, 16, 21, 0);
    expect(new Date(dubaiWeekStart(now, 0)).toISOString()).toBe('2026-11-15T20:00:00.000Z');
    expect(new Date(dubaiWeekStart(now, 1)).toISOString()).toBe('2026-11-08T20:00:00.000Z');
  });

  it('buckets prices on a log scale and counts every price once', () => {
    const h = priceHistogram([50, 500, 5000, 5000, 5_000_000], 6);
    expect(h).toHaveLength(6);
    expect(h.reduce((s, b) => s + b.count, 0)).toBe(5);
    expect(h[0].from).toBe(50);
    expect(h[5].count).toBe(1);
    expect(priceHistogram([0, -1])).toEqual([]);
  });

  it('has a rule for every quality type', () => {
    for (const t of QUALITY_TYPES) expect(QUALITY_SQL[t]).toBeTruthy();
  });
});

describe('AdminInsightsService nudges', () => {
  const db = { query: jest.fn() };
  const svc = new AdminInsightsService(db as any, {} as any);
  beforeEach(() => db.query.mockReset());

  it('validates type and ids', async () => {
    await expect(svc.nudge({ id: 1, role: 'admin' }, 'ugly', [1])).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.nudge({ id: 1, role: 'admin' }, 'no_photos', [])).rejects.toBeInstanceOf(BadRequestException);
  });

  it('notifies each live ad owner and audits it', async () => {
    db.query.mockResolvedValueOnce([{ id: 3, title: 'Car', userId: 9 }]).mockResolvedValue([]);
    await expect(svc.nudge({ id: 1, role: 'admin' }, 'no_photos', [3, 3, 'x'])).resolves.toEqual({ sent: 1 });
    expect(db.query.mock.calls[1][1][0]).toBe(9);
    expect(db.query.mock.calls[2][0]).toContain("'quality.nudge'");
  });
});
