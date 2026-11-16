'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { apiCall } from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

type State = 'hidden' | 'off' | 'on' | 'blocked' | 'busy';

// "Turn on notifications" for new chat messages. Renders nothing until push is configured on
// the server (VAPID keys) and the browser supports it.
export default function PushOptIn() {
  const [state, setState] = useState<State>('hidden');
  const [key, setKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
    fetch(`${API_URL}/push/config`)
      .then((r) => r.json())
      .then(async (j) => {
        if (!j?.data?.enabled || !j.data.publicKey) return;
        setKey(j.data.publicKey);
        if (Notification.permission === 'denied') return setState('blocked');
        const reg = await navigator.serviceWorker.ready;
        setState((await reg.pushManager.getSubscription()) ? 'on' : 'off');
      })
      .catch(() => {});
  }, []);

  async function turnOn() {
    if (!key) return;
    setError('');
    setState('busy');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return setState(permission === 'denied' ? 'blocked' : 'off');
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));
      await apiCall('/push/subscribe', { method: 'POST', body: JSON.stringify(sub.toJSON()) });
      setState('on');
    } catch {
      setError('Could not turn on notifications. Please try again.');
      setState('off');
    }
  }

  async function turnOff() {
    setState('busy');
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await apiCall('/push/unsubscribe', { method: 'POST', body: JSON.stringify(sub.toJSON()) }).catch(() => {});
        await sub.unsubscribe();
      }
    } finally {
      setState('off');
    }
  }

  if (state === 'hidden') return null;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-blue-50 p-4 ring-1 ring-blue-100">
      <p className="flex items-center gap-2 text-sm text-blue-950">
        {state === 'on' ? <Bell className="h-4 w-4" aria-hidden="true" /> : <BellOff className="h-4 w-4" aria-hidden="true" />}
        {state === 'on'
          ? 'Notifications are on for this browser. You will hear about new messages and offers.'
          : state === 'blocked'
            ? 'Notifications are blocked for Suqly in your browser settings.'
            : 'Get a notification when a buyer or seller messages you.'}
      </p>
      {state === 'on' ? (
        <button type="button" onClick={turnOff} className="rounded-lg border border-blue-600 px-3 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-100">Turn off</button>
      ) : state !== 'blocked' ? (
        <button type="button" onClick={turnOn} disabled={state === 'busy'} className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
          {state === 'busy' ? 'Turning on…' : 'Turn on notifications'}
        </button>
      ) : null}
      {error && <p role="alert" className="w-full text-sm text-red-700">{error}</p>}
    </div>
  );
}
