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

// Rent vs buy over a number of years, comparing what each path leaves you with at the end.
// Buyer: pays deposit + buying costs, mortgage, service charge and upkeep, then sells.
// Renter: invests the deposit and buying costs instead, plus any monthly saving versus the buyer.
export interface RentBuyInputs {
  price: number;
  downPct: number;
  ratePct: number;
  loanYears: number;
  annualRent: number;
  years: number; // how long you plan to stay
  buyingCostsPct: number; // DLD 4% + agent 2% + mortgage registration etc.
  serviceCharge: number; // AED per year
  upkeepPct: number; // maintenance, % of price per year
  growthPct: number; // property value change per year
  rentRisePct: number; // rent change per year
  investPct: number; // return on money not put into the home
  sellingCostsPct: number;
}

export const RENT_BUY_DEFAULTS: Omit<RentBuyInputs, 'price' | 'annualRent'> = {
  downPct: 20, ratePct: 4.5, loanYears: 25, years: 7, buyingCostsPct: 7, serviceCharge: 15000, upkeepPct: 0.5,
  growthPct: 3, rentRisePct: 3, investPct: 5, sellingCostsPct: 2,
};

export type RentBuyYear = { year: number; buyWorth: number; rentWorth: number; buyCost: number; rentCost: number };

export function rentVsBuy(i: RentBuyInputs): { rows: RentBuyYear[]; better: 'buy' | 'rent'; difference: number; upfront: number; monthly: number } {
  const years = Math.round(clamp(i.years, 1, 30));
  const pay = monthlyPayment({ price: i.price, downPct: i.downPct, ratePct: i.ratePct, years: i.loanYears });
  const r = clamp(i.ratePct, 0, 30) / 100 / 12;
  const upfront = i.price * (clamp(i.downPct, 0, 100) / 100) + i.price * (clamp(i.buyingCostsPct, 0, 20) / 100);
  let balance = pay.loan;
  let portfolio = upfront; // the renter keeps and invests this
  let rent = Math.max(0, i.annualRent);
  let buyCost = upfront;
  let rentCost = 0;
  const rows: RentBuyYear[] = [];
  for (let y = 1; y <= years; y++) {
    let mortgagePaid = 0;
    for (let m = 0; m < 12 && balance > 0.005; m++) {
      const interest = balance * r;
      const payment = Math.min(pay.monthly, balance + interest);
      balance = balance + interest - payment;
      mortgagePaid += payment;
    }
    const value = i.price * Math.pow(1 + i.growthPct / 100, y);
    const ownerSpend = mortgagePaid + Math.max(0, i.serviceCharge) + i.price * (clamp(i.upkeepPct, 0, 10) / 100);
    buyCost += ownerSpend;
    rentCost += rent;
    // Whoever spends less this year invests the difference; the buyer's saving goes to the renter's side as a negative.
    portfolio = portfolio * (1 + i.investPct / 100) + (ownerSpend - rent);
    rent *= 1 + i.rentRisePct / 100;
    const buyWorth = value * (1 - clamp(i.sellingCostsPct, 0, 10) / 100) - Math.max(0, balance);
    rows.push({ year: y, buyWorth: Math.round(buyWorth), rentWorth: Math.round(portfolio), buyCost: Math.round(buyCost), rentCost: Math.round(rentCost) });
  }
  const last = rows[rows.length - 1];
  return { rows, better: last.buyWorth >= last.rentWorth ? 'buy' : 'rent', difference: Math.abs(last.buyWorth - last.rentWorth), upfront: Math.round(upfront), monthly: Math.round(pay.monthly) };
}
