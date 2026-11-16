import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Plans and subscriptions', robots: { index: false, follow: false } };

export default function SubscriptionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
