'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Crosshair, List, Loader2, MapPin } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { CATEGORIES, EMIRATES, primaryImage, readListingsBody } from '@/lib/site';
import { formatDistance, LatLng, locate, sortByDistance } from '@/lib/map-location';
import type { MapListing } from '@/components/ListingsMap';

const ListingsMap = dynamic(() => import('@/components/ListingsMap'), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading map" /></div>,
});

const MAX = 100;

export default function MapBrowser() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const category = params.get('category') ?? '';
  const emirate = params.get('emirate') ?? '';
  const [items, setItems] = useState<MapListing[] | null>(null);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [error, setError] = useState('');
  const [me, setMe] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);

  function nearMe() {
    if (!('geolocation' in navigator)) {
      setError('Your browser cannot share your location.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setError(err.code === err.PERMISSION_DENIED ? 'Location is blocked. Allow location for this site to sort ads near you.' : 'Could not get your location. Try again.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    setError('');
    const q = new URLSearchParams({ limit: String(MAX), page: '1' });
    if (category) q.set('category', category);
    if (emirate) q.set('emirate', emirate);
    apiCall(`/listings?${q.toString()}`)
      .then((res) => {
        if (cancelled) return;
        const body = readListingsBody(res);
        setItems(body.items as MapListing[]);
        setTotal(body.total);
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
          setError('Could not load listings.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [category, emirate]);

  const placed = useMemo(() => (items ?? []).filter((l) => locate(l)), [items]);
  // With a location, the list runs nearest first and shows each ad's distance.
  const ordered = useMemo(
    () => (me ? sortByDistance(items ?? [], me) : (items ?? []).map((item) => ({ item, km: null as number | null, exact: false }))),
    [items, me],
  );

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-white px-4 py-3">
        <h1 className="mr-2 flex items-center gap-2 text-lg font-bold text-gray-900">
          <MapPin className="h-5 w-5 text-blue-600" aria-hidden="true" /> Map search
        </h1>
        <label className="text-sm">
          <span className="sr-only">Category</span>
          <select value={category} onChange={(e) => setFilter('category', e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="sr-only">Emirate</span>
          <select value={emirate} onChange={(e) => setFilter('emirate', e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
            <option value="">All emirates</option>
            {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </select>
        </label>
        <p className="ml-auto text-sm text-gray-600" aria-live="polite">
          {items === null ? 'Loading…' : `${placed.length} on map${total > MAX ? ` (newest ${MAX} of ${total.toLocaleString('en-US')})` : ''}`}
        </p>
        <button
          type="button"
          onClick={nearMe}
          disabled={locating}
          aria-pressed={Boolean(me)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-60 ${me ? 'bg-blue-600 text-white' : 'border border-blue-600 text-blue-700 hover:bg-blue-50'}`}
        >
          {locating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Crosshair className="h-4 w-4" aria-hidden="true" />} Near me
        </button>
        <button
          type="button"
          onClick={() => setView((v) => (v === 'map' ? 'list' : 'map'))}
          className="lg:hidden inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-sm font-semibold text-white"
        >
          {view === 'map' ? <><List className="h-4 w-4" aria-hidden="true" /> List</> : <><MapPin className="h-4 w-4" aria-hidden="true" /> Map</>}
        </button>
      </div>

      {error && <p role="alert" className="bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid min-h-0 flex-1 lg:grid-cols-[380px_1fr]">
        <ul className={`${view === 'list' ? 'block' : 'hidden'} lg:block min-h-0 overflow-y-auto border-r border-gray-200 bg-white`}>
          {ordered.map(({ item: l, km }) => {
            const img = primaryImage(l);
            const approx = locate(l)?.exact === false;
            return (
              <li key={l.id}>
                <Link
                  href={`/listings/${l.id}`}
                  onMouseEnter={() => setSelected(l.id)}
                  onFocus={() => setSelected(l.id)}
                  className={`flex gap-3 border-b border-gray-100 p-3 hover:bg-blue-50 ${selected === l.id ? 'bg-amber-50' : ''}`}
                >
                  <span className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {img && <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-gray-900">
                      {l.price == null ? 'Price on request' : `${l.currency || 'AED'} ${Number(l.price).toLocaleString('en-US')}`}
                    </span>
                    <span className="block truncate text-sm text-gray-700">{l.title}</span>
                    <span className="block text-xs text-gray-500">
                      {[l.community, EMIRATES.find((e) => e.slug === l.emirate)?.name].filter(Boolean).join(', ')}
                      {km !== null && <> · <span className="font-semibold text-blue-700">{approx ? '~' : ''}{formatDistance(km)} away</span></>}
                      {approx && km === null && ' · approx. location'}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          {items !== null && items.length === 0 && <li className="p-6 text-center text-sm text-gray-500">No listings for these filters.</li>}
        </ul>
        <div className={`${view === 'map' ? 'block' : 'hidden'} lg:block min-h-[60vh] lg:min-h-0 relative z-0`}>
          {items !== null && <ListingsMap listings={placed} selectedId={selected} onSelect={setSelected} userPosition={me} />}
        </div>
      </div>
    </div>
  );
}
