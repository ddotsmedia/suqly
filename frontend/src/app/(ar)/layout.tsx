import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import Analytics from '@/components/Analytics';
import PageViewBeacon from '@/components/PageViewBeacon';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { jsonLdHtml } from '@/lib/seo';
import { baseMetadata, baseViewport, organizationJsonLd, websiteJsonLd } from '@/lib/site-shell';
import '../globals.css';

// Arabic (RTL) root layout: the <html> element carries lang and dir for every /ar page.
// IBM Plex Sans Arabic is self-hosted by next/font at build time (Arabic subset, swap).
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plex-arabic',
});

export const metadata: Metadata = {
  ...baseMetadata,
  openGraph: { ...baseMetadata.openGraph, locale: 'ar_AE' },
};
export const viewport = baseViewport;

export default function ArabicRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={plexArabic.variable} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml([organizationJsonLd, websiteJsonLd]) }}
        />
      </head>
      <body className={plexArabic.className}>
        <div id="root">
          {children}
        </div>
        <Analytics />
        <PageViewBeacon />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
