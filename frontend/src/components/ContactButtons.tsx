'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, MessageCircle, Phone } from 'lucide-react';
import { ApiError, revealContact } from '@/lib/api';

type Method = 'call' | 'whatsapp';

const TEXT = {
  en: { call: 'Call', whatsapp: 'WhatsApp', failed: 'Could not get the number. Please use chat.' },
  ar: { call: 'اتصال', whatsapp: 'واتساب', failed: 'تعذّر الحصول على الرقم. يرجى استخدام الدردشة.' },
};

// Call / WhatsApp for sellers who switched it on. The number is fetched only when a signed-in
// buyer taps; signed-out visitors go to sign-in and come back to the ad.
export default function ContactButtons({
  listingId,
  lang = 'en',
  size = 'sm',
}: {
  listingId: number;
  lang?: 'en' | 'ar';
  size?: 'sm' | 'lg';
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [busy, setBusy] = useState<Method | null>(null);
  const [error, setError] = useState('');
  const t = TEXT[lang];

  const go = async (method: Method) => {
    let token: string | null = null;
    try { token = localStorage.getItem('auth_token'); } catch { /* storage blocked */ }
    const signIn = lang === 'ar' ? '/ar/auth' : '/auth';
    if (!token) {
      router.push(`${signIn}?next=${encodeURIComponent(pathname || `/listings/${listingId}`)}`);
      return;
    }
    // Open the WhatsApp tab now, inside the tap, so pop-up blockers allow it; point it once the number arrives.
    const tab = method === 'whatsapp' ? window.open('', '_blank') : null;
    setBusy(method);
    setError('');
    try {
      const c = await revealContact(listingId, method);
      if (method === 'call') window.location.href = c.telUrl;
      else if (tab) tab.location.href = c.whatsappUrl;
      else window.location.href = c.whatsappUrl;
    } catch (e) {
      tab?.close();
      if (e instanceof ApiError && e.status === 401) {
        router.push(`${signIn}?next=${encodeURIComponent(pathname || `/listings/${listingId}`)}`);
        return;
      }
      setError(e instanceof ApiError && e.status < 500 && e.message ? e.message : t.failed);
    } finally {
      setBusy(null);
    }
  };

  const pad = size === 'lg' ? 'px-4 py-3 text-base' : 'px-3 py-2 text-sm';
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => go('call')} disabled={busy !== null} className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700 disabled:opacity-60 ${pad}`}>
          {busy === 'call' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Phone className="h-4 w-4" aria-hidden="true" />}
          {t.call}
        </button>
        <button type="button" onClick={() => go('whatsapp')} disabled={busy !== null} className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-600 font-semibold text-white hover:bg-green-700 disabled:opacity-60 ${pad}`}>
          {busy === 'whatsapp' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <MessageCircle className="h-4 w-4" aria-hidden="true" />}
          {t.whatsapp}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
