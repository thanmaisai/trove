import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { env, hasSupabasePublic } from '@/lib/env';

/**
 * Browser client. It keeps the session in cookies, which is what lets the
 * middleware, the admin page and the API routes see who is signed in.
 * Check isSupabaseAvailable before using it.
 */
export const supabase = hasSupabasePublic
  ? createBrowserClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  : ({} as unknown as SupabaseClient<Database>);

export const isSupabaseAvailable = hasSupabasePublic;
