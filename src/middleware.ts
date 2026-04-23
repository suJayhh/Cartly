import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Routes that require authentication
const protectedRoutes = ['/api/user'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if route requires auth
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));

  if (isProtectedRoute) {
    const token = request.cookies.get('auth_token')?.value;

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Note: Actual token verification happens in route handlers
    // For a production app, use a proper session store or JWT verification library
    // that works in Edge Runtime, or move auth check to server-side handlers
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/user/:path*']
};
