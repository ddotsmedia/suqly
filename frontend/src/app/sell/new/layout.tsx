import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Post an ad', robots: { index: false, follow: false } };

export default function SellNewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
