import type { Metadata } from 'next';
import { Accessibility } from 'lucide-react';
import StaticPage from '@/components/StaticPage';
import { keywordsFor } from '@/lib/seo';
import { PAGE_KEYWORDS } from '@/lib/seo-keywords';

export const metadata: Metadata = {
  alternates: { canonical: '/accessibility' },
  title: 'Accessibility Statement',
  keywords: keywordsFor(...PAGE_KEYWORDS['/accessibility']),
  description: 'How Suqly works to make its marketplace usable for everyone, in English and Arabic.',
};

export default function AccessibilityPage() {
  return (
    <StaticPage title="Accessibility Statement" subtitle="How we make Suqly usable for everyone." icon={Accessibility} gradient="from-teal-800 via-teal-700 to-emerald-600">
      <p>
        Suqly aims to make the marketplace usable for everyone, in English and Arabic, on phones, tablets and
        computers. We work towards the WCAG 2.1 AA guidelines.
      </p>
      <p>
        The site supports keyboard navigation, readable text sizes and right-to-left layout in Arabic. Images
        uploaded by sellers should include a description where possible.
      </p>
      <p>
        Some parts of the site may not yet meet every guideline. If you find a barrier, please tell us through the
        Contact page and we will look into it.
      </p>
    </StaticPage>
  );
}
