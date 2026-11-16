// Server-side data for the stores directory and storefront pages.
import { API_URL, ListingSummary, readListingsBody } from '@/lib/site';

export interface StoreSummary {
  id: number;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  verified: boolean;
  premium: boolean;
  listingsCount: number;
  topCategory: string | null;
  emirates: string[];
  coverImage: string | null;
  joinedAt: string;
}

export interface StoreProfile {
  id: number;
  displayName?: string | null;
  avatarUrl?: string | null;
  sellerBio?: string | null;
  responseRate?: number | null;
  premiumTier?: string | null;
  profileVerified?: boolean;
  listingsCount?: number;
  joinedAt?: string;
}

export async function fetchStores(filters: { emirate?: string; category?: string; q?: string } = {}): Promise<StoreSummary[]> {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v) params.set(k, v);
  try {
    const res = await fetch(`${API_URL}/sellers/stores${params.size ? `?${params}` : ''}`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchStore(id: number): Promise<{ profile: StoreProfile | null; listings: ListingSummary[]; total: number }> {
  try {
    const [p, l] = await Promise.all([
      fetch(`${API_URL}/sellers/${id}`, { next: { revalidate: 300 } }),
      fetch(`${API_URL}/sellers/${id}/listings?limit=60`, { next: { revalidate: 300 } }),
    ]);
    const profile = p.ok ? ((await p.json())?.data ?? null) : null;
    const body = l.ok ? readListingsBody(await l.json()) : { items: [], total: 0 };
    return { profile, listings: body.items, total: body.total };
  } catch {
    return { profile: null, listings: [], total: 0 };
  }
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'S';
}

// Category tabs for a storefront: categories present in the store's ads, most ads first.
export function categoryCounts(listings: { category?: string }[]): { slug: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const l of listings) if (l.category) counts.set(l.category, (counts.get(l.category) ?? 0) + 1);
  return [...counts.entries()].map(([slug, count]) => ({ slug, count })).sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}
