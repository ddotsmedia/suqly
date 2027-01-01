'use client';

import { useEffect } from 'react';

// Opened from a group tracking link (?g=<code>): count it once per browser per day and remember
// the code, so a sign-up that follows is credited to that group.
export default function TrackLinkBeacon() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('g');
    if (!code || !/^[a-z0-9-]{2,30}$/.test(code)) return;
    const day = new Date().toISOString().slice(0, 10);
    let seen = false;
    try {
      seen = localStorage.getItem(`suqly_track_seen:${code}`) === day;
      localStorage.setItem(`suqly_track_seen:${code}`, day);
      localStorage.setItem('suqly_track', code);
    } catch { /* private mode: count the visit, skip the sign-up credit */ }
    if (seen) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/track/open`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, count: true }),
    }).catch(() => {});
  }, []);
  return null;
}
