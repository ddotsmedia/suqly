import type { Metadata } from 'next';
import { Lock } from 'lucide-react';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  keywords: keywordsFor(...PAGE_KEYWORDS['/privacy']),
  robots: { index: false, follow: true },
};

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy Policy" subtitle="What we collect, why, and your choices." icon={Lock} gradient="from-slate-900 via-indigo-800 to-blue-700">
      <p>The full privacy policy is being finalised and will be published here.</p>
    </StaticPage>
  );
}
