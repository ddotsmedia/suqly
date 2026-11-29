'use client';

import { useMemo, useState } from 'react';

// End-of-service gratuity estimate under UAE Federal Decree-Law 33 of 2021 (private sector):
// 21 days' basic wage per year for the first 5 years, 30 days per year after, pro rata for part
// years, nothing under 1 year, capped at 2 years' wage. Daily wage = basic ÷ 30.
export function gratuity(basic: number, years: number): number {
  if (!(basic > 0) || !(years >= 1)) return 0;
  const daily = basic / 30;
  const days = Math.min(years, 5) * 21 + Math.max(0, years - 5) * 30;
  return Math.min(days * daily, basic * 24);
}

export default function GratuityCalculator() {
  const [basic, setBasic] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const years = useMemo(() => {
    const a = Date.parse(start);
    const b = Date.parse(end);
    return Number.isFinite(a) && Number.isFinite(b) && b > a ? (b - a) / (365 * 86_400_000) : 0;
  }, [start, end]);
  const amount = gratuity(Number(basic), years);
  const field = 'mt-1.5 w-full rounded-lg border-2 border-gray-200 px-3 py-2 outline-hidden focus:border-blue-500';

  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-gray-100 sm:p-7">
      <h2 className="text-lg font-bold text-gray-900">Gratuity calculator</h2>
      <p className="mt-1 text-sm text-gray-500">Private-sector estimate. Uses your last basic salary, not allowances.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium text-gray-800">
          Basic salary (AED / month)
          <input type="number" inputMode="numeric" min={0} value={basic} onChange={(e) => setBasic(e.target.value)} placeholder="e.g. 5000" className={field} />
        </label>
        <label className="block text-sm font-medium text-gray-800">
          First working day
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={field} />
        </label>
        <label className="block text-sm font-medium text-gray-800">
          Last working day
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={field} />
        </label>
      </div>
      <div className="mt-5 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-100" aria-live="polite">
        {years > 0 && years < 1 ? (
          <p className="text-sm text-emerald-900">Under one year of service: no gratuity is due.</p>
        ) : amount > 0 ? (
          <>
            <p className="text-sm text-emerald-800">Estimated gratuity for {years.toFixed(1)} years</p>
            <p className="text-3xl font-bold text-emerald-900">AED {Math.round(amount).toLocaleString('en-US')}</p>
          </>
        ) : (
          <p className="text-sm text-emerald-900">Enter your basic salary and dates.</p>
        )}
      </div>
      <p className="mt-3 text-xs text-gray-500">An estimate only. Unpaid leave, unpaid amounts you owe, free-zone rules and government or DIFC/ADGM contracts can change the figure. Check with MoHRE or your employer.</p>
    </div>
  );
}
