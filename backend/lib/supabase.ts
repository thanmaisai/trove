import { createClient } from '@supabase/supabase-js';
import { Database } from '../types/supabase';

// These environment variables are set in .env.local
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Check if Supabase credentials are available
const hasSupabaseCredentials = supabaseUrl && supabaseAnonKey;

// Log warning if credentials are missing
if (!hasSupabaseCredentials) {
  console.warn('Supabase credentials are missing. Using local data fallback.');
}

// Create a single supabase client for interacting with your database
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// Flag to indicate if Supabase is available
export const isSupabaseAvailable = hasSupabaseCredentials;
