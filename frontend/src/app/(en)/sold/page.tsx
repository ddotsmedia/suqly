import { API_URL, findEmirate, timeAgo } from '@/lib/site';
import { aed } from '@/lib/verticals';
import SoldClient from './SoldClient';

export const revalidate = 300;

type SoldItem = { id: number; title: string; price: number; soldAt: string; emirate: string | null };
type SoldResult = { count: number; median: number | null; low: number | null; high: number | null; items: SoldItem[] };

async function loadSold(): Promise<SoldResult | null> {
  try {
    const res = await fetch(`${API_URL}/price-guide/sold`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    return (await res.json()).data ?? null;
  } catch {
    return null;
  }
}

// Server component: the sold summary and recent sales are in the HTML before any JavaScript runs.
export default async function SoldPage() {
  const data = await loadSold();
  const fallback = data ? (
    <section className="mx-auto max-w-5xl px-4 py-8" aria-labelledby="sold-summary">
      <h2 id="sold-summary" className="text-xl font-bold text-gray-900">Recent sold prices</h2>
      {data.median !== null && data.low !== null && data.high !== null ? (
        <p className="mt-2 text-gray-700">Typical sold price {aed(data.median)}. Most sold between {aed(data.low)} and {aed(data.high)}, from {data.count} sales.</p>
      ) : (
        <p className="mt-2 text-gray-700">No sales found yet.</p>
      )}
      <ul className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
        {data.items.slice(0, 12).map((it) => (
          <li key={it.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0">
              <span className="block truncate font-semibold text-gray-900">{it.title}</span>
              <span className="text-xs text-gray-500">{findEmirate(it.emirate ?? '')?.name ?? 'UAE'} · sold {timeAgo(it.soldAt)}</span>
            </span>
            <span className="shrink-0 font-bold text-gray-900">{aed(it.price)}</span>
          </li>
        ))}
      </ul>
    </section>
  ) : null;
  return <SoldClient fallback={fallback} />;
}
