// Route guard: runs before every page and API request
import { NextResponse } from 'next/server';
import { COOKIE, HOME, readToken } from '@/lib/session';

const ALLOWED = {
  'kitchen helper': ['/kitchen', '/api/kitchen'],
  rider: ['/rider', '/api/rider'],
};

export function proxy(req) {
  const { pathname } = req.nextUrl;
  if (pathname === '/api/health' || pathname.startsWith('/api/auth/')) return NextResponse.next();

  const user = readToken(req.cookies.get(COOKIE)?.value);
  const isApi = pathname.startsWith('/api/');

  if (!user) {
    if (pathname === '/login') return NextResponse.next();
    return isApi
      ? NextResponse.json({ error: 'Please log in' }, { status: 401 })
      : NextResponse.redirect(new URL('/login', req.url));
  }

  if (pathname === '/login') return NextResponse.redirect(new URL(HOME[user.role], req.url));

  const ok =
    user.role === 'owner' ||
    ALLOWED[user.role]?.some((p) => pathname === p || pathname.startsWith(p + '/'));
  if (ok) return NextResponse.next();

  return isApi
    ? NextResponse.json({ error: 'Not allowed' }, { status: 403 })
    : NextResponse.redirect(new URL(HOME[user.role], req.url));
}

export const config = {
  matcher: ['/((?!_next/|favicon.ico|.*\\.(?:svg|jpg|jpeg|png|webp|gif|ico)$).*)'],
};
