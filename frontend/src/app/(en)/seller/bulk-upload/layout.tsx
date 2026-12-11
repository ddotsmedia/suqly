import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Bulk upload ads', robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
