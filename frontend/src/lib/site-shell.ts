import type { Metadata, Viewport } from 'next';
import { SITE_URL, SUPPORT_WHATSAPP } from '@/lib/site';
import { keywordsFor } from '@/lib/seo';

// Shared by the English and Arabic root layouts (app/(en) and app/(ar)).
export const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Suqly - UAE Marketplace',
    template: '%s | Suqly',
  },
  description: 'Find verified local listings with confidence. Browse, buy, and sell locally in UAE.',
  keywords: keywordsFor(),
  robots: 'index, follow',
  appleWebApp: { capable: true, title: 'Suqly', statusBarStyle: 'default' },
  openGraph: {
    type: 'website',
    siteName: 'Suqly',
    locale: 'en_AE',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Suqly - UAE Marketplace',
    description: 'Find verified local listings with confidence. Browse, buy, and sell locally in UAE.',
  },
};

export const baseViewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Suqly',
  url: SITE_URL,
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    telephone: SUPPORT_WHATSAPP.e164,
    areaServed: 'AE',
    availableLanguage: ['English'],
    url: `${SITE_URL}/contact`,
  },
};

export const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Suqly',
  url: SITE_URL,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${SITE_URL}/listings?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
};
