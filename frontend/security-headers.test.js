const { securityHeaders, canonicalHostRedirects } = require('./security-headers');
const nextConfig = require('./next.config');

const header = (key) => securityHeaders.find((h) => h.key === key)?.value;

describe('security headers (audit Phase 1)', () => {
  it('sets the baseline browser protections', () => {
    expect(header('Strict-Transport-Security')).toBe('max-age=31536000');
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(header('Permissions-Policy')).toContain('geolocation=(self)');
    expect(header('Permissions-Policy')).toContain('camera=()');
  });

  it('ships CSP in report-only mode with framing blocked', () => {
    expect(header('Content-Security-Policy')).toBeUndefined();
    expect(header('Content-Security-Policy-Report-Only')).toContain("frame-ancestors 'none'");
    expect(header('Content-Security-Policy-Report-Only')).toContain("object-src 'none'");
  });

  it('does not enable HSTS for subdomains or preload yet', () => {
    expect(header('Strict-Transport-Security')).not.toMatch(/includeSubDomains|preload/);
  });

  it('applies headers to every route and hides X-Powered-By', async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    const rules = await nextConfig.headers();
    expect(rules).toEqual([{ source: '/:path*', headers: securityHeaders }]);
  });

  it('permanently redirects www.suqly.com to the apex host, keeping the path', async () => {
    const rules = await nextConfig.redirects();
    expect(rules).toBe(canonicalHostRedirects);
    expect(rules[0]).toMatchObject({
      source: '/:path*',
      has: [{ type: 'host', value: 'www.suqly.com' }],
      destination: 'https://suqly.com/:path*',
      permanent: true,
    });
  });
});
