// Host rules for the admin panel. Pure functions so the proxy and the tests share them.

export const DEFAULT_ADMIN_HOST = 'admin.suqly.com';

const stripPort = (host: string) => host.toLowerCase().split(',')[0].trim().replace(/:\d+$/, '');

export function isAdminHost(host: string, adminHost = DEFAULT_ADMIN_HOST): boolean {
  return stripPort(host) === stripPort(adminHost || DEFAULT_ADMIN_HOST);
}

// Local development has no subdomain, so /admin stays reachable on localhost.
export function isLocalHost(host: string): boolean {
  const h = stripPort(host);
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
}

export type AdminRoute = { type: 'next' } | { type: 'rewrite'; pathname: string } | { type: 'not-found' };

export function adminRoute(host: string, pathname: string, adminHost?: string): AdminRoute {
  if (isAdminHost(host, adminHost)) {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return { type: 'next' };
    return { type: 'rewrite', pathname: pathname === '/' ? '/admin' : `/admin${pathname}` };
  }
  if ((pathname === '/admin' || pathname.startsWith('/admin/')) && !isLocalHost(host)) return { type: 'not-found' };
  return { type: 'next' };
}

// Links inside the panel: "/users" on admin.suqly.com, "/admin/users" on localhost.
export function adminPath(base: string, path: string): string {
  const clean = path === '/' ? '' : path;
  return `${base}${clean}` || '/';
}
