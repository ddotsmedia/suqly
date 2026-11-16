'use client';

import { useEffect, useRef } from 'react';
import type { Map as LeafletMap, LayerGroup } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ListingSummary, primaryImage } from '@/lib/site';
import { LatLng, locate, shortPrice, UAE_CENTRE } from '@/lib/map-location';

export type MapListing = ListingSummary & { latitude?: number | string | null; longitude?: number | string | null };

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

// Leaflet map with a price bubble per listing. Leaflet touches `window`, so it is loaded on
// the client only. Popups are built from escaped text, never from raw listing HTML.
export default function ListingsMap({
  listings,
  selectedId,
  onSelect,
  userPosition,
}: {
  listings: MapListing[];
  selectedId?: number | null;
  onSelect?: (id: number) => void;
  userPosition?: LatLng | null;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const leaflet = useRef<typeof import('leaflet') | null>(null);
  const markers = useRef(new Map<number, import('leaflet').Marker>());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;
    import('leaflet').then((L) => {
      if (cancelled || !el.current || map.current) return;
      leaflet.current = L;
      map.current = L.map(el.current, { scrollWheelZoom: true }).setView([UAE_CENTRE.lat, UAE_CENTRE.lng], 8);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map.current);
      layer.current = L.layerGroup().addTo(map.current);
      draw();
      showMe();
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw() {
    const L = leaflet.current;
    if (!L || !map.current || !layer.current) return;
    layer.current.clearLayers();
    markers.current.clear();
    const points: [number, number][] = [];
    for (const l of listings) {
      const at = locate(l);
      if (!at) continue;
      const icon = L.divIcon({
        className: '',
        html: `<span class="suqly-pin${at.exact ? '' : ' is-approx'}">${escapeHtml(shortPrice(l.price))}</span>`,
        // The icon box is the bubble itself, so the whole bubble is clickable.
        iconSize: [64, 26],
        iconAnchor: [32, 30],
      });
      const img = primaryImage(l);
      const marker = L.marker([at.position.lat, at.position.lng], { icon, title: l.title })
        .bindPopup(
          `<a href="/listings/${Number(l.id)}" class="suqly-popup">${img ? `<img src="${escapeHtml(img)}" alt="" />` : ''}<strong>${escapeHtml(
            l.price == null ? 'Price on request' : `${l.currency || 'AED'} ${Number(l.price).toLocaleString('en-US')}`,
          )}</strong><span>${escapeHtml(l.title)}</span>${at.exact ? '' : '<em>Approximate location</em>'}</a>`,
        )
        .on('click', () => onSelectRef.current?.(l.id));
      marker.addTo(layer.current);
      markers.current.set(l.id, marker);
      points.push([at.position.lat, at.position.lng]);
    }
    if (points.length && !userPosition) map.current.fitBounds(points, { padding: [40, 40], maxZoom: 13 });
    highlight();
  }

  // Selection only restyles pins; redrawing would close an open popup.
  function highlight() {
    for (const [id, marker] of markers.current) {
      const on = id === selectedId;
      marker.getElement()?.querySelector('.suqly-pin')?.classList.toggle('is-selected', on);
      marker.setZIndexOffset(on ? 1000 : 0);
    }
  }

  // "You are here" dot; centres the map on the user when they share their location.
  const me = useRef<import('leaflet').CircleMarker | null>(null);
  function showMe() {
    const L = leaflet.current;
    if (!L || !map.current) return;
    me.current?.remove();
    me.current = null;
    if (!userPosition) return;
    me.current = L.circleMarker([userPosition.lat, userPosition.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 })
      .bindTooltip('You are here')
      .addTo(map.current);
    map.current.setView([userPosition.lat, userPosition.lng], 12);
  }

  useEffect(draw, [listings]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(showMe, [userPosition]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(highlight, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} className="h-full w-full" role="region" aria-label="Map of listings" />;
}
