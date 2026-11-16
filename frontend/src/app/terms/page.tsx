import type { Metadata } from 'next';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Terms of Use',
  keywords: keywordsFor(...PAGE_KEYWORDS['/terms']),
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <StaticPage title="Terms of Use">
      <p>The full terms of use are being finalised and will be published here.</p>
    </StaticPage>
  );
}
