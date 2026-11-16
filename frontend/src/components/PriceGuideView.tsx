import Link from 'next/link';
import { ArrowRight, Info } from 'lucide-react';
import { aed, aedShort, GROUP_HEADINGS, groupLabel, PriceGroup, PriceStats, rangeBar } from '@/lib/price-guide';

export function PriceSummary({ stats, title, listingsHref, sample }: { stats: PriceStats | null; title: string; listingsHref: string; sample: number }) {
  if (!stats) {
    return (
      <div className="rounded-3xl bg-white p-8 shadow-xs ring-1 ring-gray-100">
        <p className="text-lg font-bold text-gray-900">{title}</p>
        <p className="mt-2 text-gray-600">
          Not enough ads yet to give a fair price {sample > 0 && `(${sample} found, we need at least 3)`}. Try a wider search, or check back soon.
        </p>
        <Link href={listingsHref} className="mt-4 inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline">See matching ads <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
    );
  }
  const bar = rangeBar(stats);
  return (
    <div className="rounded-3xl bg-white p-6 shadow-xs ring-1 ring-gray-100 md:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">{title}</p>
      <p className="mt-2 text-4xl font-extrabold text-gray-900 md:text-5xl">{aed(stats.median)}</p>
      <p className="mt-1 text-gray-600">Typical asking price (median of {stats.count.toLocaleString('en-US')} ads)</p>

      <div className="mt-8" aria-hidden="true">
        <div className="relative h-3 rounded-full bg-gray-100">
          <div className="absolute inset-y-0 rounded-full bg-linear-to-r from-emerald-400 to-teal-500" style={{ left: `${bar.from}%`, width: `${Math.max(bar.to - bar.from, 2)}%` }} />
          <div className="absolute -top-1.5 h-6 w-1.5 -translate-x-1/2 rounded-full bg-gray-900" style={{ left: `${bar.median}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-xs text-gray-500"><span>{aedShort(stats.min)}</span><span>{aedShort(stats.max)}</span></div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Most ads between', `${aedShort(stats.p25)} – ${aedShort(stats.p75)}`],
          ['Median', aed(stats.median)],
          ['Lowest', aed(stats.min)],
          ['Highest', aed(stats.max)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-gray-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
            <dd className="mt-1 font-bold text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href={listingsHref} className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-5 py-2.5 font-semibold text-white hover:bg-gray-800">
        See {stats.count.toLocaleString('en-US')} matching ads <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

export function PriceTable({ groupBy, groups, linkFor }: { groupBy: string; groups: PriceGroup[]; linkFor?: (g: PriceGroup) => string }) {
  if (groups.length === 0) return null;
  const heading = GROUP_HEADINGS[groupBy] ?? 'Breakdown';
  return (
    <section className="rounded-3xl bg-white shadow-xs ring-1 ring-gray-100">
      <h2 className="px-6 pt-6 text-lg font-bold text-gray-900">{heading}</h2>
      <div className="overflow-x-auto">
        <table className="mt-3 w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th scope="col" className="px-6 py-2 font-semibold">{heading.replace(/^By /, '').replace(/^\w/, (c) => c.toUpperCase())}</th>
              <th scope="col" className="px-3 py-2 font-semibold">Typical price</th>
              <th scope="col" className="hidden px-3 py-2 font-semibold sm:table-cell">Most ads between</th>
              <th scope="col" className="px-6 py-2 text-right font-semibold">Ads</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.key} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                <th scope="row" className="px-6 py-3 font-semibold text-gray-900">
                  {linkFor ? <Link href={linkFor(g)} className="text-blue-700 hover:underline">{groupLabel(groupBy, g)}</Link> : groupLabel(groupBy, g)}
                </th>
                <td className="px-3 py-3 font-bold text-gray-900">{aedShort(g.median)}</td>
                <td className="hidden px-3 py-3 text-gray-600 sm:table-cell">{aedShort(g.p25)} – {aedShort(g.p75)}</td>
                <td className="px-6 py-3 text-right text-gray-600">{g.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PriceGuideNote({ windowDays }: { windowDays: number }) {
  return (
    <p className="flex gap-2 rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        Based on asking prices of live and sold ads on Suqly from the last {Math.round(windowDays / 30)} months. Groups with fewer than 3 ads are hidden.
        Asking prices are a guide, not a valuation; condition, mileage and extras change what a buyer will pay.
      </span>
    </p>
  );
}

export function FilterChips({ items }: { items: { label: string; href: string; active: boolean }[] }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {items.map((i) => (
        <Link
          key={i.href + i.label}
          href={i.href}
          aria-current={i.active ? 'page' : undefined}
          className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${i.active ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 ring-1 ring-gray-200 hover:ring-gray-400'}`}
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}
