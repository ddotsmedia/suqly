export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://suqly.com').replace(/\/$/, '');
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Suqly's own WhatsApp support line (not a seller's number).
export const SUPPORT_WHATSAPP = {
  e164: '+971509379212',
  display: '+971 50 937 9212',
};

// wa.me link to Suqly support, optionally with a prefilled message.
export function supportWhatsAppUrl(message?: string): string {
  const digits = SUPPORT_WHATSAPP.e164.replace(/\D/g, '');
  return message ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : `https://wa.me/${digits}`;
}

// Values must match the backend enums in backend/src/listings/listing.entity.ts.
export const CATEGORIES = [
  { slug: 'goods', name: 'Goods', description: 'Items to buy and sell, from electronics to household goods.' },
  { slug: 'property', name: 'Property', description: 'Properties listed for sale or rent across the UAE.' },
  { slug: 'motors', name: 'Motors', description: 'Cars, bikes and vehicle listings.' },
  { slug: 'jobs', name: 'Jobs', description: 'Job listings from employers and recruiters.' },
  { slug: 'services', name: 'Services', description: 'Services offered by local providers.' },
  { slug: 'businesses', name: 'Businesses', description: 'Businesses for sale or partnership.' },
] as const;

export const EMIRATES = [
  { slug: 'dubai', name: 'Dubai' },
  { slug: 'abudhabi', name: 'Abu Dhabi' },
  { slug: 'sharjah', name: 'Sharjah' },
  { slug: 'ajman', name: 'Ajman' },
  { slug: 'umm_al_quwain', name: 'Umm Al Quwain' },
  { slug: 'ras_al_khaimah', name: 'Ras Al Khaimah' },
  { slug: 'fujairah', name: 'Fujairah' },
  { slug: 'al_ain', name: 'Al Ain' },
] as const;

// Areas with guide pages. `name` must match the community value listings are saved with.
export const COMMUNITIES = [
  { slug: 'dubai-marina', name: 'Dubai Marina', emirate: 'dubai' },
  { slug: 'downtown-dubai', name: 'Downtown Dubai', emirate: 'dubai' },
  { slug: 'business-bay', name: 'Business Bay', emirate: 'dubai' },
  { slug: 'jumeirah-village-circle', name: 'Jumeirah Village Circle', emirate: 'dubai' },
  { slug: 'dubai-hills-estate', name: 'Dubai Hills Estate', emirate: 'dubai' },
  { slug: 'al-barsha', name: 'Al Barsha', emirate: 'dubai' },
  { slug: 'jumeirah', name: 'Jumeirah', emirate: 'dubai' },
  { slug: 'deira', name: 'Deira', emirate: 'dubai' },
  { slug: 'al-quoz', name: 'Al Quoz', emirate: 'dubai' },
  { slug: 'dubai-silicon-oasis', name: 'Dubai Silicon Oasis', emirate: 'dubai' },
  { slug: 'al-reem-island', name: 'Al Reem Island', emirate: 'abudhabi' },
  { slug: 'yas-island', name: 'Yas Island', emirate: 'abudhabi' },
  { slug: 'saadiyat-island', name: 'Saadiyat Island', emirate: 'abudhabi' },
  { slug: 'al-raha-beach', name: 'Al Raha Beach', emirate: 'abudhabi' },
  { slug: 'khalifa-city', name: 'Khalifa City', emirate: 'abudhabi' },
  { slug: 'mohammed-bin-zayed-city', name: 'Mohammed Bin Zayed City', emirate: 'abudhabi' },
  { slug: 'al-majaz', name: 'Al Majaz', emirate: 'sharjah' },
  { slug: 'al-nahda-sharjah', name: 'Al Nahda', emirate: 'sharjah' },
  { slug: 'al-taawun', name: 'Al Taawun', emirate: 'sharjah' },
  { slug: 'muwaileh', name: 'Muwaileh', emirate: 'sharjah' },
  { slug: 'aljada', name: 'Aljada', emirate: 'sharjah' },
  { slug: 'al-khan', name: 'Al Khan', emirate: 'sharjah' },
] as const;
export type Community = (typeof COMMUNITIES)[number];

export const DUBAI_COMMUNITIES = COMMUNITIES.filter((c) => c.emirate === 'dubai');

export function findCommunity(slug: string): Community | undefined {
  return COMMUNITIES.find((c) => c.slug === slug);
}
export const findDubaiCommunity = (slug: string) => DUBAI_COMMUNITIES.find((c) => c.slug === slug);

// Area names offered when posting an ad in this emirate.
export function communitiesFor(emirate: string): string[] {
  return COMMUNITIES.filter((c) => c.emirate === emirate).map((c) => c.name);
}

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path}`;
}

export function findCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function findEmirate(slug: string) {
  return EMIRATES.find((e) => e.slug === slug);
}

export interface ListingSummary {
  id: number;
  title: string;
  price: number | null;
  currency?: string;
  category?: string;
  emirate?: string;
  community?: string;
  updatedAt?: string;
  publishedAt?: string;
  createdAt?: string;
  condition?: string;
  status?: string;
  attributes?: Record<string, string | number | boolean | undefined>;
  previousPrice?: number; // set on price-drop results
  user?: { displayName?: string; phoneVerified?: boolean; employerVerified?: boolean; showPhoneContact?: boolean };
  images?: { thumbnailUrl?: string; fullUrl?: string; imageUrl?: string }[];
}

export const CONDITION_LABELS: Record<string, string> = {
  new: 'New',
  'like-new': 'Like new',
  used: 'Used',
  'for-parts': 'For parts',
};

// Reads GET /listings in every shape it has used:
//   { success, data: [...], pagination: { pages, total } }   (current API)
//   { success, data: { data: [...], pages, total } }          (older wrapper)
//   { data: [...], pages, total }                             (unwrapped)
export function readListingsBody(json: any): { items: ListingSummary[]; pages: number; total: number } {
  const inner = json?.data && !Array.isArray(json.data) ? json.data : json ?? {};
  const items = Array.isArray(json?.data) ? json.data : Array.isArray(inner?.data) ? inner.data : [];
  const paging = json?.pagination ?? inner?.pagination ?? inner ?? {};
  return {
    items,
    pages: Math.max(Number(paging.pages) || 1, 1),
    total: Number(paging.total) || items.length,
  };
}

// "Just now", "5 min ago", "3 h ago", "2 days ago", then a short date after a week.
export function timeAgo(value?: string | Date | null, now: number = Date.now()): string {
  if (!value) return '';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor(Math.max(now - then, 0) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return new Date(then).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function primaryImage(listing: ListingSummary): string | null {
  const img = listing.images?.[0];
  return img?.thumbnailUrl || img?.fullUrl || img?.imageUrl || null;
}

// Used by the sitemap. Returns [] if the API is unreachable so the build still succeeds.
export async function fetchAllListings(): Promise<ListingSummary[]> {
  const pageSize = 100;
  const all: ListingSummary[] = [];
  try {
    for (let page = 1; page <= 500; page++) {
      const res = await fetch(`${API_URL}/listings?page=${page}&limit=${pageSize}`, {
        next: { revalidate: 3600 },
      });
      if (!res.ok) break;
      const { items, pages } = readListingsBody(await res.json());
      all.push(...items);
      if (page >= pages || items.length === 0) break;
    }
  } catch {
    return all;
  }
  return all;
}

// Used by category, emirate and make pages. Returns the newest items plus the live total for the filter.
export async function fetchListingsPage(
  filters: { category?: string; subcategory?: string; emirate?: string; community?: string; itemType?: string; make?: string; purpose?: string },
  limit = 24,
): Promise<{ items: ListingSummary[]; total: number }> {
  const params = new URLSearchParams({ page: '1', limit: String(limit) });
  if (filters.category) params.set('category', filters.category);
  if (filters.subcategory) params.set('subcategory', filters.subcategory);
  if (filters.emirate) params.set('emirate', filters.emirate);
  if (filters.community) params.set('community', filters.community);
  if (filters.itemType) params.set('itemType', filters.itemType);
  if (filters.make) params.set('make', filters.make);
  if (filters.purpose) params.set('purpose', filters.purpose);
  try {
    const res = await fetch(`${API_URL}/listings?${params.toString()}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return { items: [], total: 0 };
    const { items, total } = readListingsBody(await res.json());
    return { items, total };
  } catch {
    return { items: [], total: 0 };
  }
}

export async function fetchListingsFiltered(
  filters: { category?: string; subcategory?: string; emirate?: string; community?: string; itemType?: string; make?: string; purpose?: string },
  limit = 24,
): Promise<ListingSummary[]> {
  return (await fetchListingsPage(filters, limit)).items;
}
