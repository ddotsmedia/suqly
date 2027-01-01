import Analytics from '@/components/Analytics';
import PageViewBeacon from '@/components/PageViewBeacon';
import TrackLinkBeacon from '@/components/TrackLinkBeacon';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import { jsonLdHtml } from '@/lib/seo';
import { baseMetadata, baseViewport, organizationJsonLd, websiteJsonLd } from '@/lib/site-shell';
import '../globals.css';

export const metadata = baseMetadata;
export const viewport = baseViewport;

// English root layout. Arabic pages use app/(ar), which sets <html lang="ar" dir="rtl">.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml([organizationJsonLd, websiteJsonLd]) }}
        />
      </head>
      <body>
        <div id="root">
          {children}
        </div>
        <Analytics />
        <PageViewBeacon />
        <TrackLinkBeacon />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
