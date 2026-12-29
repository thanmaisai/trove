import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { LRUCache } from 'lru-cache';
import pRetry from 'p-retry';
import { Database } from '../types/supabase';

type QueryError = { code?: string; message: string };
type QueryResult = PromiseLike<{ data: unknown; error: QueryError | null }>;
type TableName = keyof Database['public']['Tables'];

// Cache configuration
const CACHE_SIZE = 100;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Initialize cache
const queryCache = new LRUCache<string, object>({
  max: CACHE_SIZE,
  ttl: CACHE_TTL
});

// These environment variables are set in .env.local
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Check if Supabase credentials are available
const hasSupabaseCredentials = supabaseUrl && (supabaseAnonKey || supabaseServiceKey);

// Log warning if credentials are missing
if (!hasSupabaseCredentials) {
  console.warn('Supabase credentials are missing. Using local data fallback.');
}

// Create clients with different permission levels
let supabaseAnon: SupabaseClient<Database> | null = null;
let supabaseAdmin: SupabaseClient<Database> | null = null;

// Initialize clients only if credentials are available
if (supabaseUrl) {
  if (supabaseAnonKey) {
    supabaseAnon = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  if (supabaseServiceKey) {
    supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
}

// Flag to indicate if Supabase is available
export const isSupabaseAvailable = hasSupabaseCredentials;

/**
 * Get the appropriate Supabase client based on the required permission level
 * @param requireAdmin Whether admin permissions are required
 * @returns The appropriate Supabase client
 */
export function getSupabaseClient(requireAdmin: boolean = false): SupabaseClient<Database> | null {
  if (requireAdmin) {
    return supabaseAdmin || supabaseAnon;
  }
  return supabaseAnon;
}

/**
 * Execute a Supabase query with retries and error handling
 * @param operation Function that performs the actual query
 * @param fallbackData Optional fallback data if query fails
 * @returns The result of the operation or fallback data
 */
export async function executeSupabaseQuery<T>(
  operation: () => QueryResult,
  fallbackData?: T
): Promise<T> {
  if (!isSupabaseAvailable) {
    console.warn('Supabase not available, using fallback data');
    if (fallbackData !== undefined) return fallbackData;
    throw new Error('Supabase not available and no fallback data provided');
  }

  try {
    const result = await pRetry(
      async () => {
        const response = await operation();
        const { data, error } = response;

        if (error) {
          // Determine if error is retryable
          const isRetryable =
            error.code === '429' || // Too many requests
            error.code === '500' || // Internal server error
            error.code === '503' || // Service unavailable
            error.message?.includes('timeout');

          if (isRetryable) {
            throw new Error(`Retryable Supabase error: ${error.message}`);
          } else {
            // Non-retryable error
            throw new pRetry.AbortError(`Non-retryable Supabase error: ${error.message}`);
          }
        }

        return data;
      },
      {
        retries: MAX_RETRIES,
        minTimeout: RETRY_DELAY,
        onFailedAttempt: error => {
          console.warn(`Supabase query attempt failed (${error.attemptNumber}/${MAX_RETRIES + 1}): ${error.message}`);
        }
      }
    );

    return result as T;
  } catch (error) {
    console.error('All Supabase query attempts failed:', error);

    if (fallbackData !== undefined) {
      return fallbackData;
    }

    throw error;
  }
}

/**
 * Fetch data from Supabase with caching
 * @param table The Supabase table to query
 * @param queryBuilder Function to build the query
 * @param cacheKey Key to store the result in cache
 * @param fallbackData Optional fallback data if query fails
 * @param ttl Cache time-to-live in milliseconds
 */
export async function fetchFromSupabase<T>(
  table: string,
  queryBuilder: (client: SupabaseClient<Database>) => QueryResult,
  cacheKey: string,
  fallbackData?: T,
  ttl: number = CACHE_TTL
): Promise<T> {
  // Check cache first
  const cachedResult = queryCache.get(cacheKey);
  if (cachedResult) {
    console.log(`Cache hit for key: ${cacheKey}`);
    return cachedResult as T;
  }

  const client = getSupabaseClient();
  if (!client) {
    if (fallbackData !== undefined) return fallbackData;
    throw new Error('Supabase client not available');
  }

  try {
    const result = await executeSupabaseQuery<T>(
      () => queryBuilder(client),
      fallbackData
    );

    // Cache the result
    if (result) {
      queryCache.set(cacheKey, result, { ttl });
    }

    return result;
  } catch (error) {
    console.error(`Error fetching from Supabase for ${cacheKey}:`, error);

    if (fallbackData !== undefined) {
      return fallbackData;
    }

    throw error;
  }
}

/**
 * Insert data into Supabase
 * @param table The Supabase table
 * @param data The data to insert
 * @param requireAdmin Whether admin permissions are required
 */
export async function insertIntoSupabase<T>(
  table: TableName,
  data: object,
  requireAdmin: boolean = true
): Promise<T> {
  const client = getSupabaseClient(requireAdmin);
  if (!client) {
    throw new Error('Supabase client not available');
  }

  return executeSupabaseQuery<T>(
    () => client.from(table).insert(data as never).select().single()
  );
}

/**
 * Update data in Supabase
 * @param table The Supabase table
 * @param data The data to update
 * @param match The column and value to match for the update
 * @param requireAdmin Whether admin permissions are required
 */
export async function updateInSupabase<T>(
  table: TableName,
  data: object,
  match: { column: string; value: string },
  requireAdmin: boolean = true
): Promise<T> {
  const client = getSupabaseClient(requireAdmin);
  if (!client) {
    throw new Error('Supabase client not available');
  }

  return executeSupabaseQuery<T>(
    () => client.from(table).update(data as never).eq(match.column, match.value as never).select().single()
  );
}

/**
 * Clear cache entries matching a pattern
 * @param pattern Pattern to match cache keys
 */
export function clearCache(pattern?: string): void {
  if (!pattern) {
    queryCache.clear();
    return;
  }

  const regex = new RegExp(pattern);
  for (const key of queryCache.keys()) {
    if (regex.test(key)) {
      queryCache.delete(key);
    }
  }
}

// Export the default client for backward compatibility
export const supabase = supabaseAnon;