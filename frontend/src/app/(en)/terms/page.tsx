import type { Metadata } from 'next';
import { Scale } from 'lucide-react';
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
    <StaticPage title="Terms of Use" subtitle="The rules for using Suqly." icon={Scale} gradient="from-slate-900 via-slate-700 to-blue-700">
      <p>The full terms of use are being finalised and will be published here.</p>
    </StaticPage>
  );
}
