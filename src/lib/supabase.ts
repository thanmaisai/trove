import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/supabase';
import { env, hasSupabasePublic } from '@/lib/env';

// Create a single supabase client for interacting with your database
export const supabase = hasSupabasePublic
  ? createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : // If no credentials, create a dummy client that will error on use; callers should gate on isSupabaseAvailable
    ({} as unknown as ReturnType<typeof createClient<Database>>);

// Flag to indicate if Supabase is available
export const isSupabaseAvailable = hasSupabasePublic;