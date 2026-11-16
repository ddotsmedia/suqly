import type { Metadata } from 'next';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Press',
  keywords: keywordsFor(...PAGE_KEYWORDS['/press']),
  robots: { index: false, follow: true },
};

export default function PressPage() {
  return (
    <StaticPage title="Press">
      <p>For press enquiries, contact details will be published here.</p>
    </StaticPage>
  );
}
