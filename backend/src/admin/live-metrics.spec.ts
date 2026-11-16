import { LiveMetrics, normalizePath } from './live-metrics';
import { dubaiDays, dubaiMidnight, pctChange } from './admin-analytics.service';

describe('normalizePath', () => {
  it('drops query strings and groups ids', () => {
    expect(normalizePath('/listings/123?ref=home#top')).toBe('/listings/:id');
    expect(normalizePath('/stores/7/reviews/')).toBe('/stores/:id/reviews');
    expect(normalizePath('/')).toBe('/');
  });

  it('rejects admin pages, other hosts and junk', () => {
    expect(normalizePath('/admin/users')).toBeNull();
    expect(normalizePath('//evil.com/x')).toBeNull();
    expect(normalizePath('https://x.com/')).toBeNull();
    expect(normalizePath(42)).toBeNull();
    expect(normalizePath('/' + 'a'.repeat(300))).toBeNull();
  });
});

describe('LiveMetrics', () => {
  let t = Date.UTC(2026, 10, 16, 12, 0, 30);
  const clock = () => t;

  it('counts requests per minute, skips panel and plumbing paths, tracks errors and latency', () => {
    const m = new LiveMetrics(clock);
    m.recordRequest('/listings', 200, 40, '8.8.8.8', 'a');
    m.recordRequest('/listings/5', 500, 60, '8.8.8.8', 'a');
    m.recordRequest('/admin/live', 200, 5, '8.8.8.8', 'a');
    m.recordRequest('/health', 200, 1, '8.8.8.8', 'a');
    const s = m.snapshot(60);
    const last = s.series[s.series.length - 1];
    expect(last).toMatchObject({ requests: 2, errors: 1, avgMs: 50 });
    expect(s.series).toHaveLength(60);
    expect(s.errorRate).toBe(50);
  });

  it('counts distinct public visitors in the last 5 minutes, not Docker-internal calls', () => {
    const m = new LiveMetrics(clock);
    m.recordRequest('/listings', 200, 1, '8.8.8.8', 'chrome');
    m.recordRequest('/listings', 200, 1, '8.8.8.8', 'chrome');
    m.recordRequest('/listings', 200, 1, '1.1.1.1', 'safari');
    m.recordRequest('/listings', 200, 1, '172.18.0.4', 'node');
    m.recordRequest('/listings', 200, 1, '::ffff:10.0.0.2', 'node');
    expect(m.snapshot().visitorsNow).toBe(2);
    t += 6 * 60_000;
    expect(m.snapshot().visitorsNow).toBe(0);
  });

  it('ranks top pages over 30 minutes', () => {
    const m = new LiveMetrics(clock);
    expect(m.recordPageView('/listings/1')).toBe(true);
    m.recordPageView('/listings/2');
    m.recordPageView('/search?q=car');
    expect(m.recordPageView('/admin')).toBe(false);
    expect(m.snapshot().topPages).toEqual([{ path: '/listings/:id', views: 2 }, { path: '/search', views: 1 }]);
    t += 31 * 60_000;
    expect(m.snapshot().topPages).toEqual([]);
  });

  it('counts each chat user once across tabs', () => {
    const m = new LiveMetrics(clock);
    m.socketConnected(1);
    m.socketConnected(1);
    m.socketConnected(2);
    expect(m.snapshot().chatOnline).toBe(2);
    m.socketDisconnected(1);
    expect(m.snapshot().chatOnline).toBe(2);
    m.socketDisconnected(1);
    m.socketDisconnected(3);
    expect(m.snapshot().chatOnline).toBe(1);
  });
});

describe('analytics helpers', () => {
  it('uses UAE midnight', () => {
    // 21:30 UTC on 16 Nov is 01:30 on 17 Nov in Dubai.
    const ms = Date.UTC(2026, 10, 16, 21, 30);
    expect(new Date(dubaiMidnight(ms)).toISOString()).toBe('2026-11-16T20:00:00.000Z');
    expect(dubaiDays(3, ms)).toEqual(['2026-11-15', '2026-11-16', '2026-11-17']);
  });

  it('computes percentage change', () => {
    expect(pctChange(15, 10)).toBe(50);
    expect(pctChange(5, 10)).toBe(-50);
    expect(pctChange(0, 0)).toBe(0);
    expect(pctChange(3, 0)).toBeNull();
  });
});
