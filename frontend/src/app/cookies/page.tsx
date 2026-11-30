import type { Metadata } from 'next';
import { Cookie } from 'lucide-react';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  keywords: keywordsFor(...PAGE_KEYWORDS['/cookies']),
  robots: { index: false, follow: true },
};

export default function CookiesPage() {
  return (
    <StaticPage title="Cookie Policy" subtitle="How Suqly uses cookies." icon={Cookie} gradient="from-amber-800 via-amber-600 to-yellow-500">
      <p>The full cookie policy is being finalised and will be published here.</p>
    </StaticPage>
  );
}
