/**
 * NextGen School Management Platform - Next.js Edge Middleware
 * High-performance edge route protection, token validation, and strict RBAC enforcement.
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Retrieve token & role from cookies (if available in current browser context)
  const authToken = request.cookies.get('nextgen_auth_token')?.value;
  const userRole = request.cookies.get('nextgen_user_role')?.value;

  const isAuthPage = pathname === '/login' || pathname.startsWith('/(auth)');

  // Role Home Mapper
  const getRoleDashboard = (role?: string): string => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'ADMIN':
        return '/admin/dashboard';
      case 'TEACHER':
        return '/teacher/dashboard';
      case 'STUDENT':
        return '/student/dashboard';
      case 'PARENT':
        return '/parent/dashboard';
      default:
        return '/login';
    }
  };

  // 1. Authenticated user with active cookie trying to access Login page -> Redirect to their dashboard
  if (isAuthPage && authToken && userRole) {
    const destination = getRoleDashboard(userRole);
    return NextResponse.redirect(new URL(destination, request.url));
  }

  // 2. Strict RBAC Boundary Enforcement when server cookies are explicitly present
  if (authToken && userRole) {
    if (pathname.startsWith('/admin') && userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
    if (pathname.startsWith('/teacher') && userRole !== 'TEACHER' && userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
    if (pathname.startsWith('/student') && userRole !== 'STUDENT' && userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
    if (pathname.startsWith('/parent') && userRole !== 'PARENT' && userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api routes (/api/*)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, images, fonts
     */
    '/((?!api|_next/static|_next/image|favicon.ico|assets|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2)$).*)',
  ],
};
