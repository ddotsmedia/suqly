// Pure helpers for the seller dashboard. Status names and allowed transitions
// mirror backend/src/listings/listings.service.ts (publish, pause, resume, markSold).

export interface MyListing {
  id: number;
  title: string;
  status: string;
  price?: number | string | null;
  currency?: string;
  viewCount?: number;
  createdAt?: string;
  publishedAt?: string | null;
  expiresAt?: string | null;
  emirate?: string;
  community?: string;
  images?: { thumbnailUrl?: string; fullUrl?: string; imageUrl?: string }[];
}

export type StatusTab = 'all' | 'active' | 'draft' | 'paused' | 'sold' | 'other';

export const STATUS_META: Record<string, { label: string; badge: string }> = {
  active: { label: 'Live', badge: 'bg-emerald-100 text-emerald-800' },
  draft: { label: 'Draft', badge: 'bg-gray-100 text-gray-700' },
  paused: { label: 'Paused', badge: 'bg-amber-100 text-amber-800' },
  sold: { label: 'Sold', badge: 'bg-blue-100 text-blue-800' },
  reserved: { label: 'Reserved', badge: 'bg-violet-100 text-violet-800' },
  pending_review: { label: 'In review', badge: 'bg-violet-100 text-violet-800' },
  on_hold: { label: 'On hold', badge: 'bg-orange-100 text-orange-800' },
  expired: { label: 'Ended', badge: 'bg-red-100 text-red-700' },
};

export function tabOf(status: string): StatusTab {
  if (status === 'reserved') return 'active'; // still live to buyers
  return status === 'active' || status === 'draft' || status === 'paused' || status === 'sold' ? status : 'other';
}

export function summarize(listings: MyListing[]) {
  const counts: Record<StatusTab, number> = { all: listings.length, active: 0, draft: 0, paused: 0, sold: 0, other: 0 };
  let views = 0;
  for (const l of listings) {
    counts[tabOf(l.status)]++;
    views += Number(l.viewCount) || 0;
  }
  return { counts, views };
}

export type ListingAction = 'renew' | 'publish' | 'bump' | 'pause' | 'resume' | 'reserve' | 'unreserve' | 'mark-sold';

export const ACTION_REQUEST: Record<ListingAction, { method: 'POST' | 'PUT'; path: (id: number) => string; label: string }> = {
  renew: { method: 'POST', path: (id) => `/listings/${id}/renew`, label: 'Renew free' },
  publish: { method: 'POST', path: (id) => `/listings/${id}/publish`, label: 'Publish' },
  bump: { method: 'PUT', path: (id) => `/listings/${id}/bump`, label: 'Bump to top' },
  pause: { method: 'PUT', path: (id) => `/listings/${id}/pause`, label: 'Pause' },
  resume: { method: 'PUT', path: (id) => `/listings/${id}/resume`, label: 'Resume' },
  reserve: { method: 'PUT', path: (id) => `/listings/${id}/reserve`, label: 'Reserve' },
  unreserve: { method: 'PUT', path: (id) => `/listings/${id}/unreserve`, label: 'Release' },
  'mark-sold': { method: 'PUT', path: (id) => `/listings/${id}/mark-sold`, label: 'Mark sold' },
};

// Ads run 90 days; the API allows renewing in the last 14 days, or any time after they end.
export const RENEW_WINDOW_DAYS = 14;

export function daysLeft(expiresAt: string | null | undefined, now = Date.now()): number | null {
  if (!expiresAt) return null;
  return Math.ceil((new Date(expiresAt).getTime() - now) / 86_400_000);
}

export function actionsFor(status: string, expiresAt?: string | null): ListingAction[] {
  const left = daysLeft(expiresAt);
  const renew: ListingAction[] = left !== null && left <= RENEW_WINDOW_DAYS ? ['renew'] : [];
  switch (status) {
    case 'draft':
      return ['publish'];
    case 'expired':
      return ['renew'];
    case 'active':
      return [...renew, 'bump', 'pause', 'reserve', 'mark-sold'];
    case 'reserved':
      return [...renew, 'unreserve', 'mark-sold'];
    case 'paused':
      return ['resume', 'mark-sold'];
    default:
      return [];
  }
}

// Mirrors the API rule: an active ad can be bumped once every 7 days from publish or last bump.
export const BUMP_INTERVAL_DAYS = 7;

export function bumpWait(publishedAt: string | null | undefined, now = Date.now()): number {
  if (!publishedAt) return 0;
  const ms = new Date(publishedAt).getTime() + BUMP_INTERVAL_DAYS * 86_400_000 - now;
  return ms > 0 ? Math.ceil(ms / 86_400_000) : 0;
}
