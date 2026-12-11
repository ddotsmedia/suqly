import type { Metadata } from 'next';
import { Ban } from 'lucide-react';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Prohibited Items',
  keywords: keywordsFor(...PAGE_KEYWORDS['/prohibited-items']),
  robots: { index: false, follow: true },
};

export default function ProhibitedItemsPage() {
  return (
    <StaticPage title="Prohibited Items" subtitle="Things that cannot be listed on Suqly." icon={Ban} gradient="from-rose-900 via-rose-700 to-orange-600">
      <p>
        Some items cannot be listed on Suqly. Listings for these items will be removed, and repeat breaches may lead
        to account suspension.
      </p>
      <p>Prohibited items include, but are not limited to:</p>
      <ul className="list-disc ps-6 space-y-2">
        <li>Weapons, ammunition and explosives.</li>
        <li>Illegal drugs, drug paraphernalia and prescription medicines sold without a valid prescription.</li>
        <li>Stolen goods and items you do not have the right to sell.</li>
        <li>Counterfeit or pirated goods.</li>
        <li>Alcohol and tobacco, unless a seller holds the required licence.</li>
        <li>Live animals and animal products that are restricted by UAE law.</li>
      </ul>
      <p>
        If you believe a listing breaks these rules, use the report option on the listing.
      </p>
    </StaticPage>
  );
}
