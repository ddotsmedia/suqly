// Listings the visitor opened recently, kept only in this browser (localStorage).
import type { ListingSummary } from '@/lib/site';

const KEY = 'suqly_recently_viewed';
export const RECENT_MAX = 30;

export type RecentListing = ListingSummary & { viewedAt?: string };

export function readRecent(storage: Pick<Storage, 'getItem'> | null = safeStorage()): RecentListing[] {
  try {
    const raw = storage?.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((l) => l && typeof l.id === 'number' && typeof l.title === 'string') : [];
  } catch {
    return [];
  }
}

// Moves the listing to the front, keeps at most RECENT_MAX, and stores only what a card needs.
export function addRecent(
  listing: ListingSummary,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage(),
  now: Date = new Date(),
): RecentListing[] {
  const slim: RecentListing = {
    id: listing.id,
    title: listing.title,
    price: listing.price ?? null,
    currency: listing.currency,
    category: listing.category,
    emirate: listing.emirate,
    community: listing.community,
    condition: listing.condition,
    images: (listing.images ?? []).slice(0, 1).map((i) => ({ thumbnailUrl: i.thumbnailUrl || i.fullUrl || i.imageUrl })),
    viewedAt: now.toISOString(),
  };
  const next = [slim, ...readRecent(storage).filter((l) => l.id !== listing.id)].slice(0, RECENT_MAX);
  try {
    storage?.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private mode): the feature simply does nothing.
  }
  return next;
}

export function clearRecent(storage: Pick<Storage, 'removeItem'> | null = safeStorage()): void {
  try {
    storage?.removeItem(KEY);
  } catch {
    // ignore
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

// Names used by existing callers (listing page, home and browse widgets).
export const recordRecentlyViewed = (listing: ListingSummary) => addRecent(listing);
export const readRecentlyViewed = () => readRecent();
