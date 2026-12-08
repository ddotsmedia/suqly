'use client';

import { useEffect, useRef, useState } from 'react';

// "Continue with Google" (Google Identity Services). Shown only when the server has a Google
// client id configured (GET /auth/providers), so nothing appears half-set-up. Google gives the
// browser a signed ID token; the server checks it and returns a Suqly session.

type GsiCredential = { credential?: string };
type Gsi = {
  accounts: {
    id: {
      initialize: (o: Record<string, unknown>) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};

const API = process.env.NEXT_PUBLIC_API_URL;
let scriptPromise: Promise<Gsi | null> | null = null;

function loadGsi(): Promise<Gsi | null> {
  const w = window as unknown as { google?: Gsi };
  if (w.google?.accounts?.id) return Promise.resolve(w.google);
  scriptPromise ??= new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve(w.google ?? null);
    s.onerror = () => {
      scriptPromise = null;
      resolve(null);
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export default function GoogleSignIn({
  lang,
  orText,
  agreeText,
  onToken,
  onError,
}: {
  lang: 'en' | 'ar';
  orText: string;
  agreeText: React.ReactNode;
  onToken: (credential: string) => void;
  onError: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  // Latest callbacks without re-rendering Google's button.
  const handlers = useRef({ onToken, onError });
  useEffect(() => {
    handlers.current = { onToken, onError };
  }, [onToken, onError]);

  useEffect(() => {
    let live = true;
    fetch(`${API}/auth/providers`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && typeof d?.google === 'string' && setClientId(d.google))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!clientId || !box.current) return;
    let live = true;
    loadGsi().then((gsi) => {
      if (!live || !box.current) return;
      if (!gsi) return handlers.current.onError();
      gsi.accounts.id.initialize({
        client_id: clientId,
        callback: (r: GsiCredential) => (r.credential ? handlers.current.onToken(r.credential) : handlers.current.onError()),
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      gsi.accounts.id.renderButton(box.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'center',
        width: Math.min(box.current.offsetWidth || 360, 400),
        locale: lang,
      });
    });
    return () => {
      live = false;
    };
  }, [clientId, lang]);

  if (!clientId) return null;
  return (
    <div className="mb-6">
      <div ref={box} className="flex min-h-11 w-full justify-center" />
      <p className="mt-2 text-center text-xs text-gray-500">{agreeText}</p>
      <div className="mt-5 flex items-center gap-3 text-xs uppercase text-gray-400" aria-hidden="true">
        <span className="h-px flex-1 bg-gray-200" />
        {orText}
        <span className="h-px flex-1 bg-gray-200" />
      </div>
    </div>
  );
}
