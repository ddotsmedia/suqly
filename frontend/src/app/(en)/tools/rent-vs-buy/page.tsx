'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Home } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RENT_BUY_DEFAULTS, RentBuyInputs, rentVsBuy } from '@/lib/finance';

const aed = (n: number) => `AED ${Math.round(n).toLocaleString('en-US')}`;
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const field = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-emerald-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-100';

const FIELDS: [keyof RentBuyInputs, string, string][] = [
  ['price', 'Home price (AED)', ''],
  ['annualRent', 'Yearly rent for a similar home (AED)', ''],
  ['years', 'Years you plan to stay', ''],
  ['downPct', 'Down payment (%)', 'Expats usually need at least 20% for a first home under AED 5 million.'],
  ['ratePct', 'Mortgage rate (% a year)', ''],
  ['loanYears', 'Mortgage term (years)', ''],
  ['buyingCostsPct', 'Buying costs (% of price)', 'DLD fee 4%, agent about 2%, plus mortgage registration and valuation.'],
  ['serviceCharge', 'Service charge (AED a year)', ''],
  ['upkeepPct', 'Maintenance (% of price a year)', ''],
  ['growthPct', 'Home value change (% a year)', ''],
  ['rentRisePct', 'Rent change (% a year)', ''],
  ['investPct', 'Return on savings (% a year)', 'What the renter earns by investing the deposit instead.'],
  ['sellingCostsPct', 'Selling costs (% of price)', ''],
];

export default function RentVsBuyPage() {
  const [v, setV] = useState<RentBuyInputs>({ ...RENT_BUY_DEFAULTS, price: 1_500_000, annualRent: 110_000 });
  const r = useMemo(() => rentVsBuy(v), [v]);
  const set = (k: keyof RentBuyInputs) => (e: React.ChangeEvent<HTMLInputElement>) => setV((x) => ({ ...x, [k]: e.target.value === '' ? 0 : Number(e.target.value) }));
  const last = r.rows[r.rows.length - 1];

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <section className="mx-auto max-w-6xl px-4 py-10">
        <Link href="/tools" className="text-sm font-semibold text-emerald-700">← Free tools</Link>
        <h1 className="mt-2 flex items-center gap-2 text-3xl font-bold text-gray-900"><Home className="h-7 w-7 text-emerald-600" aria-hidden="true" /> Rent or buy?</h1>
        <p className="mt-2 max-w-3xl text-gray-600">Compares what you would have after the years you plan to stay: the home&apos;s value minus the loan and selling costs, against a renter who invests the deposit and any monthly savings.</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[22rem_1fr]">
          <form className="grid gap-3 rounded-3xl bg-white p-5 shadow-xs ring-1 ring-gray-100" onSubmit={(e) => e.preventDefault()}>
            {FIELDS.map(([k, labelText, hint]) => (
              <label key={k} className="block text-sm font-medium text-gray-700">
                {labelText}
                <input type="number" inputMode="decimal" step="any" min={k === 'growthPct' || k === 'rentRisePct' ? -20 : 0} value={v[k]} onChange={set(k)} className={field} />
                {hint && <span className="mt-0.5 block text-xs text-gray-500">{hint}</span>}
              </label>
            ))}
          </form>

          <div className="min-w-0 space-y-5">
            <div className={`rounded-3xl p-6 text-white shadow-lg bg-linear-to-br ${r.better === 'buy' ? 'from-emerald-600 to-teal-700' : 'from-indigo-600 to-violet-700'}`}>
              <p className="text-sm opacity-90">After {v.years} year{v.years === 1 ? '' : 's'}</p>
              <p className="mt-1 text-3xl font-bold">{r.better === 'buy' ? 'Buying' : 'Renting'} leaves you about {aed(r.difference)} better off</p>
              <p className="mt-2 text-sm opacity-90">Cash needed to buy: {aed(r.upfront)} · Mortgage: {aed(r.monthly)} a month</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-4 ring-1 ring-gray-100"><p className="text-xs font-semibold uppercase text-gray-500">If you buy</p><p className="text-xl font-bold text-gray-900">{aed(last.buyWorth)}</p><p className="text-xs text-gray-500">home equity after selling · spent {aed(last.buyCost)}</p></div>
              <div className="rounded-2xl bg-white p-4 ring-1 ring-gray-100"><p className="text-xs font-semibold uppercase text-gray-500">If you rent</p><p className="text-xl font-bold text-gray-900">{aed(last.rentWorth)}</p><p className="text-xs text-gray-500">savings invested · rent paid {aed(last.rentCost)}</p></div>
            </div>
            <div className="rounded-3xl bg-white p-5 ring-1 ring-gray-100">
              <h2 className="font-bold text-gray-900">What you would have, year by year</h2>
              <div className="mt-3 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={r.rows} margin={{ left: 0, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis dataKey="year" tickFormatter={(y) => `Y${y}`} tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={false} />
                    <YAxis tickFormatter={(n: number) => compact.format(n)} tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={false} width={48} />
                    <Tooltip formatter={(n) => aed(Number(n))} labelFormatter={(y) => `Year ${String(y as number)}`} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Legend />
                    <Line isAnimationActive={false} type="monotone" dataKey="buyWorth" name="Buy" stroke="#059669" strokeWidth={2.5} dot={false} />
                    <Line isAnimationActive={false} type="monotone" dataKey="rentWorth" name="Rent" stroke="#6366f1" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <p className="text-xs text-gray-500">An estimate to compare options, not financial advice. Bank rates, fees and future prices will differ. <Link href="/price-guide/property" className="font-semibold text-emerald-700 hover:underline">Check typical rents and prices</Link>.</p>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
