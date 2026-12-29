import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { env, hasSupabasePublic } from '@/lib/env';

/**
 * Refreshes the Supabase session cookie on each request. Access control lives
 * in the admin page and the admin API, which check the role themselves.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!hasSupabasePublic) return response;

  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: cookiesToSet => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  try {
    // Checks the token here where it can, instead of asking Supabase on every page
    await supabase.auth.getClaims();
  } catch {
    // Public pages must still load when Supabase cannot be reached
  }

  return response;
}

export const config = {
  // Logos are public, so they skip the session check
  matcher: ['/((?!_next/static|_next/image|api/icon|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml|json)$).*)'],
};
