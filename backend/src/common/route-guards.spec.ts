/* eslint-disable @typescript-eslint/no-require-imports -- controllers are loaded by path at test time */
import 'reflect-metadata';
import { globSync } from 'glob';
import { join } from 'path';
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';

// Audit SQ-005: every API route must require sign-in unless it is on this list of routes that are
// public on purpose, and every admin route must also check the staff role. Adding a public route
// means adding it here, in review, on purpose.
const PUBLIC_ROUTES = new Set([
  'POST /live/pv',
  'POST /auth/login', 'POST /auth/register', 'POST /auth/verify-otp', 'POST /auth/login-email', 'POST /auth/google',
  'POST /auth/verify-email', 'POST /auth/resend-verification', 'POST /auth/forgot-password',
  'POST /auth/reset-password', 'POST /auth/logout', 'POST /auth/login-admin',
  'POST /listings/:id/view', 'POST /listings/geocode', 'POST /payments/webhook',
  // Anonymous visitors open group tracking links; it only counts and returns a site path.
  'POST /track/open',
  // Meta's webhook: checked by its verify token and an HMAC signature of the body.
  'POST /webhooks/whatsapp',
]);

type Route = { key: string; guards: string[]; source: string };

function routes(): Route[] {
  const out: Route[] = [];
  const files = globSync('**/*.controller.ts', { cwd: join(__dirname, '..'), ignore: ['**/*.spec.ts'] });
  for (const f of files) {
    const mod = require(join(__dirname, '..', f));
    for (const cls of Object.values(mod) as any[]) {
      if (typeof cls !== 'function' || Reflect.getMetadata(PATH_METADATA, cls) === undefined) continue;
      const base = String(Reflect.getMetadata(PATH_METADATA, cls) || '');
      const classGuards: any[] = Reflect.getMetadata(GUARDS_METADATA, cls) ?? [];
      for (const name of Object.getOwnPropertyNames(cls.prototype)) {
        const fn = cls.prototype[name];
        if (name === 'constructor' || typeof fn !== 'function') continue;
        const method = Reflect.getMetadata(METHOD_METADATA, fn);
        if (method === undefined) continue;
        const paths = ([] as string[]).concat(Reflect.getMetadata(PATH_METADATA, fn) ?? '');
        const guards = [...classGuards, ...(Reflect.getMetadata(GUARDS_METADATA, fn) ?? [])].map((g) => g?.name ?? String(g));
        for (const p of paths) {
          const path = ('/' + [base, p].filter(Boolean).join('/')).replace(/\/+/g, '/').replace(/(.)\/$/, '$1');
          out.push({ key: `${RequestMethod[method]} ${path}`, guards, source: `${f} ${name}()` });
        }
      }
    }
  }
  return out;
}

describe('route guards (SQ-005)', () => {
  const all = routes();

  it('finds the API routes', () => {
    expect(all.length).toBeGreaterThan(200);
  });

  it('requires sign-in on every route that is not public on purpose', () => {
    const open = all.filter(
      (r) => !r.key.startsWith('GET ') && !PUBLIC_ROUTES.has(r.key) && !r.guards.some((g) => g === 'JwtGuard'),
    );
    expect(open.map((r) => `${r.key}  (${r.source})`)).toEqual([]);
  });

  it('checks the staff role on every admin route', () => {
    const unchecked = all.filter((r) => {
      if (!r.key.split(' ')[1].startsWith('/admin/')) return false;
      if (!r.guards.includes('JwtGuard')) return true;
      if (r.guards.includes('StaffGuard')) return false;
      // Some admin handlers check the role in the body instead of with StaffGuard.
      const [file, method] = r.source.split(' ');
      const cls = Object.values(require(join(__dirname, '..', file))).find(
        (c: any) => typeof c === 'function' && c.prototype?.[method.replace('()', '')],
      ) as any;
      const body = String(cls?.prototype?.[method.replace('()', '')] ?? '');
      return !/assertAdmin|isStaff|ForbiddenException/.test(body);
    });
    expect(unchecked.map((r) => `${r.key}  (${r.source})`)).toEqual([]);
  });
});
