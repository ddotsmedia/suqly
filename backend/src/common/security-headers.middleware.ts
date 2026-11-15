import { NextFunction, Request, Response } from 'express';

// Baseline browser protections for API and /uploads responses (audit Phase 1).
// No CSP here: Swagger UI at /api/docs relies on inline scripts. The web app sets its own CSP.
// HSTS has no includeSubDomains/preload until every suqly.com subdomain is confirmed HTTPS-only.
export const API_SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};

export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  for (const [key, value] of Object.entries(API_SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
  next();
}
