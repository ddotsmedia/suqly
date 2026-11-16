import { financeKindFor, monthlyPayment } from '@/lib/finance';

describe('finance calculator', () => {
  it('matches the standard amortisation formula', () => {
    // AED 100,000 car, 20% down, 4.5% for 5 years: loan 80,000, about AED 1,491.46 a month.
    const r = monthlyPayment({ price: 100000, downPct: 20, ratePct: 4.5, years: 5 });
    expect(r.loan).toBe(80000);
    expect(r.monthly).toBeCloseTo(1491.46, 1);
    expect(r.months).toBe(60);
    expect(r.totalInterest).toBeCloseTo(r.monthly * 60 - 80000, 6);
    expect(r.totalInterest).toBeGreaterThan(9480);
    expect(r.totalInterest).toBeLessThan(9495);
  });
  it('handles a zero rate and full down payment', () => {
    expect(monthlyPayment({ price: 120000, downPct: 0, ratePct: 0, years: 10 }).monthly).toBe(1000);
    expect(monthlyPayment({ price: 120000, downPct: 100, ratePct: 5, years: 10 }).monthly).toBe(0);
  });
  it('clamps silly inputs instead of producing NaN', () => {
    const r = monthlyPayment({ price: 50000, downPct: 150, ratePct: -3, years: 0 });
    expect(Number.isFinite(r.monthly)).toBe(true);
    expect(r.loan).toBe(0);
  });
  it('shows the right calculator for each listing', () => {
    expect(financeKindFor('motors', {})).toBe('car');
    expect(financeKindFor('property', { purpose: 'sale' })).toBe('mortgage');
    expect(financeKindFor('property', { purpose: 'rent' })).toBeNull();
    expect(financeKindFor('goods', null)).toBeNull();
  });
});
