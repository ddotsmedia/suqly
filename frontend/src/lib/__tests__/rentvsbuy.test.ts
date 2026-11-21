import { RENT_BUY_DEFAULTS, rentVsBuy } from '@/lib/finance';

describe('rentVsBuy', () => {
  const base = { ...RENT_BUY_DEFAULTS, price: 1_500_000, annualRent: 110_000 };
  it('returns one row per year and the upfront cash', () => {
    const r = rentVsBuy(base);
    expect(r.rows).toHaveLength(7);
    expect(r.upfront).toBe(1_500_000 * 0.27);
    expect(r.monthly).toBeGreaterThan(6000);
  });
  it('favours renting when rent is cheap and prices fall', () => {
    expect(rentVsBuy({ ...base, annualRent: 40_000, growthPct: -3 }).better).toBe('rent');
  });
  it('favours buying when rent is high and prices rise', () => {
    expect(rentVsBuy({ ...base, annualRent: 160_000, growthPct: 6, years: 10 }).better).toBe('buy');
  });
  it('pays the loan off cleanly when staying longer than the term', () => {
    const r = rentVsBuy({ ...base, loanYears: 5, years: 8 });
    expect(r.rows[7].buyWorth).toBeGreaterThan(r.rows[4].buyWorth);
  });
});
