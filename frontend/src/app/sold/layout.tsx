import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Sold prices in the UAE: what used items, cars and property sold for',
  description: 'See what similar items recently sold for on Suqly: last asking prices of sold ads from the past 12 months, with the typical range. Price your ad right.',
  keywords: keywordsFor('sold prices UAE', 'used iPhone price Dubai', 'used car sold price UAE', 'what is my item worth Dubai'),
  alternates: { canonical: absoluteUrl('/sold') },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
