import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { hasSupabasePublic } from '@/lib/env';

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();

  try {
    // Only attempt to create client if env is configured
    if (!hasSupabasePublic) {
      return res;
    }

    const { pathname } = req.nextUrl;

    // Create a Supabase client configured to use cookies
    const supabase = createMiddlewareClient({ req, res });

    // Refresh session if expired - required for Server Components
    const { data: { session } } = await supabase.auth.getSession();

    // Protect /admin: require auth and specific admin email
    if (pathname.startsWith('/admin')) {
      // If no session, redirect to /login with next=/admin
      if (!session) {
        const loginUrl = new URL('/login', req.url);
        loginUrl.searchParams.set('next', pathname);
        return NextResponse.redirect(loginUrl);
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        const loginUrl = new URL('/login', req.url);
        loginUrl.searchParams.set('next', pathname);
        return NextResponse.redirect(loginUrl);
      }
      // Fetch role from profiles using RLS (user can read own row)
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      if (profile?.role !== 'admin') {
        return NextResponse.redirect(new URL('/', req.url));
      }
    }
  } catch {
    // No-op: avoid blocking requests due to auth refresh errors
  }

  return res;
}

// Specify which routes this middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};
