import type { Metadata } from 'next';
import { Briefcase } from 'lucide-react';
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
    <StaticPage title="Careers" subtitle="Help us build the UAE’s friendliest marketplace." icon={Briefcase} gradient="from-indigo-950 via-indigo-700 to-violet-600">
      <p>There are no open roles at the moment. Check back later.</p>
    </StaticPage>
  );
}
