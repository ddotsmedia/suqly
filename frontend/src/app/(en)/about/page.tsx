import type { Metadata } from 'next';
import { Info } from 'lucide-react';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'About Suqly',
  keywords: keywordsFor(...PAGE_KEYWORDS['/about']),
  description: 'Suqly is a UAE marketplace for goods, property, motors, jobs, services and businesses.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <StaticPage title="About Suqly" subtitle="A UAE marketplace for goods, property, motors, jobs, services and businesses." icon={Info} gradient="from-indigo-950 via-blue-800 to-sky-600">
      <p>
        Suqly is a UAE marketplace where people buy and sell goods, property, motors, jobs, services and businesses.
      </p>
      <p>
        Browse listings by emirate or category, or post your own. You can save items to a wishlist and set up saved
        searches to be alerted to new matches.
      </p>
    </StaticPage>
  );
}
