import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Recently viewed', robots: { index: false, follow: true } };

export default function RecentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
