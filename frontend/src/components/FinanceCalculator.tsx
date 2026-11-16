'use client';

import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { FINANCE_DEFAULTS, FinanceKind, monthlyPayment } from '@/lib/finance';

const aed = (n: number) => `AED ${Math.round(n).toLocaleString('en-US')}`;

export default function FinanceCalculator({ kind, price }: { kind: FinanceKind; price: number }) {
  const d = FINANCE_DEFAULTS[kind];
  const [downPct, setDownPct] = useState(d.downPct);
  const [ratePct, setRatePct] = useState(d.ratePct);
  const [years, setYears] = useState(d.years);
  const r = useMemo(() => monthlyPayment({ price, downPct, ratePct, years }), [price, downPct, ratePct, years]);
  const title = kind === 'car' ? 'Car loan calculator' : 'Mortgage calculator';
  const field = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900';

  return (
    <section aria-labelledby="finance-heading" className="rounded-2xl bg-white p-5 ring-1 ring-gray-200">
      <h2 id="finance-heading" className="flex items-center gap-2 text-xl font-semibold">
        <Calculator className="h-5 w-5 text-blue-600" aria-hidden="true" /> {title}
      </h2>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div className="grid grid-cols-3 items-end gap-3">
          <label className="text-sm font-medium text-gray-700">
            Down payment
            <span className="relative block">
              <input type="number" inputMode="decimal" min={0} max={100} step={5} value={downPct} onChange={(e) => setDownPct(Number(e.target.value))} className={`${field} pr-7`} />
              <span className="pointer-events-none absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 text-gray-500">%</span>
            </span>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Interest rate
            <span className="relative block">
              <input type="number" inputMode="decimal" min={0} max={30} step={0.1} value={ratePct} onChange={(e) => setRatePct(Number(e.target.value))} className={`${field} pr-7`} />
              <span className="pointer-events-none absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 text-gray-500">%</span>
            </span>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Years
            <select value={years} onChange={(e) => setYears(Number(e.target.value))} className={field}>
              {Array.from({ length: d.maxYears }, (_, i) => i + 1).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        </div>
        <div className="rounded-xl bg-blue-50 px-5 py-3 text-center md:min-w-56" aria-live="polite">
          <p className="text-sm text-blue-900">Estimated monthly payment</p>
          <p className="text-2xl font-extrabold text-blue-950">{aed(r.monthly)}</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-gray-600">
        Loan {aed(r.loan)} · down payment {aed(price - r.loan)} · total interest {aed(r.totalInterest)} over {r.months} months.
      </p>
      <p className="mt-1 text-xs text-gray-500">
        An estimate for planning only, not a loan offer. Rates, fees and minimum down payments depend on your bank and on UAE Central Bank rules.
      </p>
    </section>
  );
}
