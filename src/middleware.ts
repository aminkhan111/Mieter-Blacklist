import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyTokenEdge } from '@/lib/auth';

// Define protected routes
const protectedRoutes = [
  '/dashboard',
  '/add-customer',
  '/search',
  '/admin'
];

const adminRoutes = [
  '/admin'
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if the route is protected
  const isProtectedRoute = protectedRoutes.some(route =>
    pathname.startsWith(route)
  );

  const isAdminRoute = adminRoutes.some(route =>
    pathname.startsWith(route)
  );

  if (isProtectedRoute) {
    // Get token from cookies
    const token = request.cookies.get('token')?.value;
    console.log(`[Middleware] Route: ${pathname}, Token: ${token ? 'EXISTS' : 'MISSING'}`);

    if (!token) {
      // Redirect to login if no token
      console.log(`[Middleware] No token found, redirecting to login`);
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Verify token using Edge-compatible function
    const decoded = verifyTokenEdge(token);
    console.log(`[Middleware] Token verification: ${decoded ? 'VALID' : 'INVALID'}`);
    if (!decoded) {
      // Redirect to login if token is invalid
      console.log(`[Middleware] Invalid token, redirecting to login`);
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Check admin routes
    if (isAdminRoute && !['superadmin', 'admin'].includes(decoded.role)) {
      // Redirect to dashboard if not admin
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Add user info to headers for use in components
    const response = NextResponse.next();
    response.headers.set('x-user-id', decoded.userId);
    response.headers.set('x-user-role', decoded.role);
    response.headers.set('x-user-username', decoded.username);

    return response;
  }

  // Redirect authenticated users away from login page
  if (pathname === '/login') {
    const token = request.cookies.get('token')?.value;
    if (token && verifyTokenEdge(token)) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  // Redirect root to login
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
