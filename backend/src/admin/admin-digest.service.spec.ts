import { AdminDigestService, digestText, priceText } from './admin-digest.service';

const item = (o: Record<string, unknown> = {}) =>
  ({ id: 7, title: 'Driver *urgent*\nneeded', price: 3500, category: 'jobs', emirate: 'dubai', attributes: { salaryMax: 4500 }, createdAt: '', link: 'https://suqly.com/l/7', ...o }) as any;

describe('WhatsApp digest', () => {
  it('formats prices per category', () => {
    expect(priceText(item())).toBe('AED 3,500–4,500/month');
    expect(priceText(item({ category: 'property', price: 60000, attributes: { purpose: 'rent' } }))).toBe('AED 60,000/year');
    expect(priceText(item({ category: 'jobs', price: 0, attributes: {} }))).toBe('Salary on request');
    expect(priceText(item({ category: 'goods', price: 0 }))).toBe('');
  });

  it('builds a message with a heading, numbered ads, links and a safety line', () => {
    const t = digestText([item(), item({ id: 8, title: 'Accountant', price: 2500, attributes: {}, emirate: 'sharjah' })], { category: 'jobs', period: '24h' });
    expect(t.split('\n')[0]).toBe('💼 *2 new jobs in the UAE today* on Suqly');
    expect(t).toContain('1. Driver urgent needed\n   AED 3,500–4,500/month · Dubai\n   https://suqly.com/l/7');
    expect(t).toContain('2. Accountant\n   AED 2,500/month · Sharjah');
    expect(t).toMatch(/See more: .*\/jobs/);
    expect(t).toMatch(/Never pay for a job/);
    expect(digestText([item({ category: 'goods' })], { period: '7d' })).toMatch(/new ad in the UAE this week[\s\S]*Never pay before/);
  });

  it('only accepts known filters and clamps the limit', async () => {
    const db = { query: jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ n: '0' }]) };
    const r = await new AdminDigestService(db as any).build({ category: "jobs'; drop", emirate: 'dubai', period: 'x', limit: '99' });
    expect(r).toMatchObject({ category: null, emirate: 'dubai', period: '24h', limit: 20, text: '' });
    expect(db.query.mock.calls[0][0]).toContain('LIMIT 20');
    expect(db.query.mock.calls[0][1]).toHaveLength(2);
  });
});
