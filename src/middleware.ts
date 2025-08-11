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

    // Create a Supabase client configured to use cookies
    const supabase = createMiddlewareClient({ req, res });

    // Refresh session if expired - required for Server Components
    await supabase.auth.getSession();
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
