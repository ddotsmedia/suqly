// Where to put a listing on the map. Exact coordinates are used when the seller gave them;
// otherwise the listing is placed near the centre of its area (community, else emirate) with a
// small, stable offset so several ads in one area do not sit on top of each other.

export interface LatLng {
  lat: number;
  lng: number;
}

// Approximate centres, accurate to an area rather than a building.
export const EMIRATE_CENTRES: Record<string, LatLng> = {
  dubai: { lat: 25.2048, lng: 55.2708 },
  abudhabi: { lat: 24.4539, lng: 54.3773 },
  sharjah: { lat: 25.3463, lng: 55.4209 },
  ajman: { lat: 25.4052, lng: 55.5136 },
  umm_al_quwain: { lat: 25.5647, lng: 55.5552 },
  ras_al_khaimah: { lat: 25.8007, lng: 55.9762 },
  fujairah: { lat: 25.1288, lng: 56.3265 },
  al_ain: { lat: 24.2075, lng: 55.7447 },
};

export const COMMUNITY_CENTRES: Record<string, LatLng> = {
  'dubai marina': { lat: 25.0805, lng: 55.1403 },
  'downtown dubai': { lat: 25.1972, lng: 55.2744 },
  'business bay': { lat: 25.1850, lng: 55.2650 },
  'jumeirah village circle': { lat: 25.0597, lng: 55.2066 },
  'dubai hills estate': { lat: 25.1035, lng: 55.2443 },
  'al barsha': { lat: 25.1136, lng: 55.1966 },
  jumeirah: { lat: 25.2048, lng: 55.2422 },
  deira: { lat: 25.2711, lng: 55.3075 },
  'al quoz': { lat: 25.1400, lng: 55.2350 },
  'dubai silicon oasis': { lat: 25.1185, lng: 55.3820 },
};

export const UAE_CENTRE: LatLng = { lat: 24.9, lng: 55.3 };

export interface Placeable {
  id: number;
  emirate?: string;
  community?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

const inUae = (p: LatLng) => p.lat > 22 && p.lat < 26.5 && p.lng > 51 && p.lng < 57;

// Deterministic 0..1 values from the listing id, so a marker never jumps between visits.
function hash01(id: number, salt: number): number {
  const x = Math.sin(id * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function locate(listing: Placeable): { position: LatLng; exact: boolean } | null {
  const lat = Number(listing.latitude);
  const lng = Number(listing.longitude);
  if (listing.latitude != null && listing.longitude != null && Number.isFinite(lat) && Number.isFinite(lng) && inUae({ lat, lng })) {
    return { position: { lat, lng }, exact: true };
  }
  const community = listing.community ? COMMUNITY_CENTRES[listing.community.trim().toLowerCase()] : undefined;
  const centre = community ?? (listing.emirate ? EMIRATE_CENTRES[listing.emirate] : undefined);
  if (!centre) return null;
  // About ±600 m inside a community, ±3 km around an emirate centre.
  const spread = community ? 0.006 : 0.03;
  return {
    position: {
      lat: centre.lat + (hash01(listing.id, 1) - 0.5) * 2 * spread,
      lng: centre.lng + (hash01(listing.id, 2) - 0.5) * 2 * spread,
    },
    exact: false,
  };
}

export function shortPrice(price: number | string | null | undefined): string {
  if (price === null || price === undefined || price === '') return 'Ask';
  const n = Number(price);
  if (!Number.isFinite(n)) return 'Ask';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(Math.round(n));
}

// Great-circle distance in kilometres (haversine).
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round(km * 10) * 100)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

// Listings ordered nearest first; ads that cannot be placed go last.
export function sortByDistance<T extends Placeable>(items: T[], from: LatLng): { item: T; km: number | null; exact: boolean }[] {
  return items
    .map((item) => {
      const at = locate(item);
      return { item, km: at ? distanceKm(from, at.position) : null, exact: at?.exact ?? false };
    })
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
}
