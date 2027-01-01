'use client';

import { useState } from 'react';
import QRCode from 'qrcode';
import { Share2 } from 'lucide-react';
import { drawShareCard, loadImage, sameSiteSrc } from '@/lib/share-card';

// A phone-sized picture of the ad (photo, price, QR code) for WhatsApp Status and groups.
export default function ShareCard({ id, title, price, place, photo }: { id: number; title: string; price: string; place: string; photo: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function make() {
    setBusy(true);
    setError('');
    try {
      const url = `${window.location.origin}/listings/${id}?utm_source=share-card`;
      const qr = await loadImage(await QRCode.toDataURL(url, { margin: 1, width: 320 }));
      // If the photo cannot be loaded the card still works without it.
      const image = photo ? await loadImage(sameSiteSrc(photo, window.location.origin)).catch(() => null) : null;
      const canvas = document.createElement('canvas');
      drawShareCard(canvas, { title, price, place, link: `${window.location.host}/listings/${id}`, qr, image });
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
      if (!blob) throw new Error('no image');
      const file = new File([blob], `suqly-${id}.jpg`, { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [file] })) {
        // Closing the share sheet is not an error.
        await navigator.share({ files: [file], title, text: url }).catch(() => {});
      } else {
        const href = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = href;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      }
    } catch {
      setError('Could not make the card. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={make} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl border border-green-600 px-5 py-3 font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60">
        <Share2 className="h-5 w-5" aria-hidden="true" /> {busy ? 'Making card…' : 'Share card for WhatsApp'}
      </button>
      {error && <p role="alert" className="mt-1 text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}
