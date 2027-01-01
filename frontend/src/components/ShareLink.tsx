'use client';

import { useState } from 'react';

// Share a page: the phone's share sheet where there is one, otherwise copy the link.
export default function ShareLink({ url, title, className = '' }: { url: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (navigator.share) return void navigator.share({ title, url }).catch(() => {});
    try { await navigator.clipboard.writeText(url); setCopied(true); } catch { window.prompt('Copy this link', url); }
  }
  return <button type="button" onClick={share} className={className}>{copied ? 'Link copied' : 'Share this sale'}</button>;
}
