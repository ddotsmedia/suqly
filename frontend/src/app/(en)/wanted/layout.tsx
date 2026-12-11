import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Wanted: what people are looking for in the UAE',
  description: 'Buyers post what they want to buy, rent or hire. Have it? Reply with your ad and start a chat on Suqly.',
  alternates: { canonical: absoluteUrl('/wanted') },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
