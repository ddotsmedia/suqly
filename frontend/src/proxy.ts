import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { adminRoute } from '@/lib/admin/host';

// The admin panel lives on its own host (admin.suqly.com). There every path maps to the
// /admin app; on the public site /admin does not exist.
export function proxy(request: NextRequest) {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
  const route = adminRoute(host, request.nextUrl.pathname, process.env.ADMIN_HOST);
  if (route.type === 'rewrite') {
    const url = request.nextUrl.clone();
    url.pathname = route.pathname;
    return NextResponse.rewrite(url);
  }
  if (route.type === 'not-found') {
    return new NextResponse('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  }
  return NextResponse.next();
}

export const config = {
  // Skip Next internals and files with an extension (images, icons, robots.txt, …).
  matcher: ['/((?!_next/|.*\\.[a-zA-Z0-9]+$).*)'],
};
