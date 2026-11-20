// Price guide data and formatting. Figures come from GET /price-guide/:vertical, which
// summarises asking prices of live and sold ads from the last 12 months.
import { API_URL, findEmirate } from '@/lib/site';
import { bedroomsLabel } from '@/lib/verticals';

export interface PriceStats {
  count: number;
  median: number;
  p25: number;
  p75: number;
  min: number;
  max: number;
}

export interface PriceGroup extends PriceStats {
  key: string;
  label: string;
}

export interface PriceGuide {
  vertical: 'motors' | 'property';
  filters: Record<string, string | number>;
  sample: number;
  summary: PriceStats | null;
  groupBy: 'make' | 'model' | 'year' | 'emirate' | 'community' | 'propertyType';
  groups: PriceGroup[];
  byBedrooms?: PriceGroup[];
  windowDays: number;
}

export async function fetchPriceGuide(vertical: 'motors' | 'property', filters: Record<string, string | undefined>): Promise<PriceGuide | null> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v) q.set(k, v);
  try {
    const res = await fetch(`${API_URL}/price-guide/${vertical}${q.size ? `?${q}` : ''}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return (await res.json())?.data ?? null;
  } catch {
    return null;
  }
}

export function aed(n: number): string {
  return `AED ${Math.round(n).toLocaleString('en-US')}`;
}

// Compact form for tight spaces: AED 85K, AED 1.2M.
export function aedShort(n: number): string {
  if (n >= 1_000_000) return `AED ${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `AED ${Math.round(n / 1_000)}K`;
  return aed(n);
}

// Positions (0-100) of the middle-half band and the median on a min..max scale.
export function rangeBar(s: PriceStats): { from: number; to: number; median: number } {
  const span = s.max - s.min;
  if (span <= 0) return { from: 0, to: 100, median: 50 };
  const pct = (v: number) => Math.min(100, Math.max(0, ((v - s.min) / span) * 100));
  return { from: pct(s.p25), to: pct(s.p75), median: pct(s.median) };
}

export function groupLabel(groupBy: string, g: PriceGroup): string {
  if (groupBy === 'emirate') return findEmirate(g.key)?.name ?? g.label;
  if (groupBy === 'bedrooms') return g.key === '5' ? '5+ beds' : (bedroomsLabel(g.key) ?? g.label);
  return g.label;
}

export const GROUP_HEADINGS: Record<string, string> = {
  make: 'By make',
  model: 'By model',
  year: 'By model year',
  emirate: 'By emirate',
  community: 'By area',
  bedrooms: 'By bedrooms',
};
