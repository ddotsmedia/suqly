// Loan maths for the car-loan and mortgage calculators on listing pages.
// Standard reducing-balance amortisation; figures are estimates, not bank offers.

export type FinanceKind = 'car' | 'mortgage';

export interface FinanceInputs {
  price: number;
  downPct: number; // 0–100
  ratePct: number; // annual, 0–30
  years: number; // 1–30
}

// Starting values a buyer can change. UAE rules set minimum down payments (20% for most car
// loans and for a first home under AED 5 million bought by an expat), so 20% is the default.
export const FINANCE_DEFAULTS: Record<FinanceKind, Omit<FinanceInputs, 'price'> & { maxYears: number }> = {
  car: { downPct: 20, ratePct: 4.5, years: 5, maxYears: 5 },
  mortgage: { downPct: 20, ratePct: 4.5, years: 25, maxYears: 25 },
};

const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo);

export function monthlyPayment(input: FinanceInputs): { loan: number; monthly: number; totalInterest: number; months: number } {
  const price = Math.max(0, input.price || 0);
  const down = clamp(input.downPct, 0, 100);
  const months = Math.round(clamp(input.years, 1, 30) * 12);
  const loan = price * (1 - down / 100);
  const r = clamp(input.ratePct, 0, 30) / 100 / 12;
  const monthly = loan === 0 ? 0 : r === 0 ? loan / months : (loan * r) / (1 - Math.pow(1 + r, -months));
  return { loan, monthly, totalInterest: Math.max(0, monthly * months - loan), months };
}

export function financeKindFor(category: string | undefined, attributes: Record<string, unknown> | null | undefined): FinanceKind | null {
  if (category === 'motors') return 'car';
  if (category === 'property' && attributes?.purpose === 'sale') return 'mortgage';
  return null;
}
