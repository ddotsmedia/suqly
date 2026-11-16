'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Counts a page view for the admin Live page: path only, no cookies, nothing stored.
// Skipped on the admin host and when the browser asks not to be tracked.
export default function PageViewBeacon() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin') || window.location.hostname.startsWith('admin.')) return;
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.globalPrivacyControl || nav.doNotTrack === '1') return;
    const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    fetch(`${api}/live/pv`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pathname }),
    }).catch(() => {});
  }, [pathname]);
  return null;
}
