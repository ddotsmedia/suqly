'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import PageHero from '@/components/PageHero';
import Footer from '@/components/Footer';
import { apiCall } from '@/lib/api';
import { NotificationRow, splitNotification } from '@/lib/notifications';
import { TrendingDown, Bell } from 'lucide-react';
import PushOptIn from '@/components/PushOptIn';

type Notification = NotificationRow;

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(true);

  const load = () =>
    apiCall('/notifications?limit=50')
      .then((res) => setItems(res.data ?? []))
      .catch(() => setError('Could not load notifications.'))
      .finally(() => setLoading(false));

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) {
      setSignedIn(false);
      setLoading(false);
      return;
    }
    load();
    // load is stable for this page's lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markRead = async (id: number) => {
    try {
      await apiCall(`/notifications/${id}/mark-read`, { method: 'POST' });
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      setError('Could not mark notification as read.');
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <PageHero title="Notifications" subtitle="Replies, offers, job updates and alerts." icon={Bell} gradient="from-amber-700 via-orange-600 to-rose-500" />
      <section className="max-w-3xl mx-auto px-4 py-10">
        <PushOptIn />

        {!signedIn && (
          <p className="text-gray-700">
            <Link href="/auth" className="text-blue-600 font-semibold">Sign in</Link> to see your notifications.
          </p>
        )}
        {signedIn && loading && <p className="text-gray-600">Loading…</p>}
        {error && <p className="text-red-600">{error}</p>}
        {signedIn && !loading && !error && items.length === 0 && (
          <p className="text-gray-600">You have no notifications.</p>
        )}

        <ul className="space-y-3">
          {items.map((n) => {
            const { text, href } = splitNotification(n);
            const drop = n.topic === 'price_drop';
            return (
            <li
              key={n.id}
              className={`rounded-xl border p-4 bg-white ${n.isRead ? 'border-gray-200' : 'border-blue-300'}`}
            >
              <div className="flex justify-between gap-4">
                <p className={`flex items-center gap-2 font-semibold ${n.isRead ? 'text-gray-800' : 'text-gray-900'}`}>
                  {drop && (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-emerald-500 to-teal-500 text-white">
                      <TrendingDown className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}
                  {n.title}
                </p>
                <span className="text-xs text-gray-500 whitespace-nowrap">{new Date(n.createdAt).toLocaleString()}</span>
              </div>
              {text && <p className="text-sm text-gray-600 mt-1">{text}</p>}
              {href && (
                <Link href={href} className="mt-2 inline-block text-sm font-semibold text-blue-700 hover:underline">
                  View listing
                </Link>
              )}
              {!n.isRead && (
                <button onClick={() => markRead(n.id)} className="mt-2 text-sm text-blue-600 font-semibold">
                  Mark as read
                </button>
              )}
            </li>
            );
          })}
        </ul>
      </section>
      <Footer />
    </main>
  );
}
