import type { Metadata } from 'next';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Careers',
  keywords: keywordsFor(...PAGE_KEYWORDS['/careers']),
  robots: { index: false, follow: true },
};

export default function CareersPage() {
  return (
    <StaticPage title="Careers">
      <p>There are no open roles at the moment. Check back later.</p>
    </StaticPage>
  );
}
