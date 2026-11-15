import { API_SECURITY_HEADERS, securityHeaders } from './security-headers.middleware';

describe('securityHeaders middleware (audit Phase 1)', () => {
  it('sets every baseline header and calls next', () => {
    const set: Record<string, string> = {};
    const res: any = { setHeader: (k: string, v: string) => (set[k] = v) };
    const next = jest.fn();

    securityHeaders({} as any, res, next);

    expect(set).toEqual(API_SECURITY_HEADERS);
    expect(set['X-Content-Type-Options']).toBe('nosniff');
    expect(set['X-Frame-Options']).toBe('DENY');
    expect(set['Strict-Transport-Security']).not.toMatch(/includeSubDomains|preload/);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('does not set a CSP that would break Swagger UI', () => {
    expect(API_SECURITY_HEADERS['Content-Security-Policy']).toBeUndefined();
  });
});
