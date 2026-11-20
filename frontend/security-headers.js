// Browser security headers and canonical-host redirect for the Next.js app (audit Phase 1).
// CommonJS so next.config.js and the Jest test can both require it.

const CANONICAL_HOST = 'suqly.com';

// Report-Only first: violations show in the browser console without blocking anything.
// Enforce it only after a clean observation period.
const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://suqly.com wss://suqly.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.sentry.io https://*.r2.cloudflarestorage.com",
  "media-src 'self' blob: https:",
  'frame-src https://www.google.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  // No includeSubDomains or preload until every suqly.com subdomain is confirmed HTTPS-only.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // geolocation=(self) keeps the "listings near me" feature working.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), payment=(), usb=(), geolocation=(self)' },
  { key: 'Content-Security-Policy-Report-Only', value: cspReportOnly },
];

const canonicalHostRedirects = [
  {
    source: '/:path*',
    has: [{ type: 'host', value: `www.${CANONICAL_HOST}` }],
    destination: `https://${CANONICAL_HOST}/:path*`,
    permanent: true,
  },
];

module.exports = { CANONICAL_HOST, securityHeaders, canonicalHostRedirects };
