import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient, type User } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';
import { env, hasSupabasePublic } from '@/lib/env';

/** Client that acts as the signed-in user, for route handlers and server components. */
export async function createUserClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: cookiesToSet => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server components cannot set cookies. The middleware refreshes the session instead.
        }
      },
    },
  });
}

/** Client that bypasses row level security. Only use it after getAccess() returned 'admin'. */
export function createServiceClient() {
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

type Access = { level: 'anonymous' } | { level: 'user' | 'admin'; user: User };

export async function getAccess(): Promise<Access> {
  if (!hasSupabasePublic) return { level: 'anonymous' };

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { level: 'anonymous' };

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  return { level: profile?.role === 'admin' ? 'admin' : 'user', user };
}
