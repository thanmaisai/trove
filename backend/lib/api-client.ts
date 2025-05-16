'use client';

import { supabase, isSupabaseAvailable } from './supabase';

// Re-export supabase client for direct use
export { supabase };

// Cache implementation
type CacheItem<T> = {
  data: T;
  timestamp: number;
};

// Cache map to store responses
const cache = new Map<string, CacheItem<any>>();

// Default cache TTL (5 minutes)
const DEFAULT_CACHE_TTL = 5 * 60 * 1000;

/**
 * Clears the entire cache or entries matching a key pattern
 * @param keyPattern Optional pattern to match cache keys
 */
export function clearCache(keyPattern?: string): void {
  if (keyPattern) {
    // Clear only keys matching the pattern
    for (const key of cache.keys()) {
      if (key.includes(keyPattern)) {
        cache.delete(key);
      }
    }
  } else {
    // Clear the entire cache
    cache.clear();
  }
}

/**
 * Pagination options for fetching data
 */
export interface PaginationOptions {
  page?: number;
  pageSize?: number;
  startIndex?: number;
  endIndex?: number;
}

/**
 * Fetches data from Supabase with caching
 * @param table The Supabase table to query
 * @param queryBuilder Function to build the query
 * @param cacheKey Key to store the result in cache
 * @param fallbackData Optional fallback data if query fails
 * @param ttl Cache time-to-live in milliseconds
 * @param pagination Optional pagination options
 */
export async function fetchFromSupabase<T>(
  table: 'ai_tools' | 'bookmarks' | string,
  queryBuilder: (builder: any) => any,
  cacheKey: string,
  fallbackData?: T,
  ttl: number = DEFAULT_CACHE_TTL,
  pagination?: PaginationOptions
): Promise<T> {
  // Check if Supabase is available
  if (!isSupabaseAvailable) {
    console.log(`Supabase not available, using fallback data for: ${cacheKey}`);
    if (fallbackData) return fallbackData;
    throw new Error('Supabase not available and no fallback data provided');
  }

  // Create a cache key that includes pagination info if provided
  let paginatedCacheKey = cacheKey;
  if (pagination) {
    // For pagination, we want to disable caching to ensure fresh data
    // This ensures we always get the latest data for each page
    console.log(`Pagination request for ${cacheKey}, page ${pagination.page}, size ${pagination.pageSize}`);
  } else {
    // Only check cache for non-paginated requests
    const cachedItem = cache.get(paginatedCacheKey);
    if (cachedItem && Date.now() - cachedItem.timestamp < ttl) {
      console.log(`Cache hit for: ${paginatedCacheKey}`);
      return cachedItem.data;
    }
  }

  try {
    // Build and execute query
    // Use type assertion to handle the string type
    const builder = supabase.from(table as any);

    // Apply pagination if provided
    let query = queryBuilder(builder);

    if (pagination) {
      if (pagination.startIndex !== undefined && pagination.endIndex !== undefined) {
        // Use range for pagination if start and end indices are provided
        query = query.range(pagination.startIndex, pagination.endIndex);
      } else if (pagination.page !== undefined && pagination.pageSize !== undefined) {
        // Use limit and offset for pagination if page and pageSize are provided
        const from = pagination.page * pagination.pageSize;
        const to = from + pagination.pageSize - 1;
        query = query.range(from, to);
      }
    }

    const { data, error } = await query;

    if (error) {
      console.error(`Supabase error for ${paginatedCacheKey}:`, error.message);
      if (fallbackData) {
        console.log(`Using fallback data for: ${paginatedCacheKey}`);
        return fallbackData;
      }
      throw error;
    }

    // Store in cache and return data
    if (data) {
      // Only cache non-paginated requests
      if (!pagination) {
        console.log(`Caching data for: ${paginatedCacheKey}`);
        cache.set(paginatedCacheKey, { data, timestamp: Date.now() });
      } else {
        console.log(`Returning paginated data for page ${pagination.page}, size ${pagination.pageSize}, items: ${data.length}`);
      }
      return data as T;
    }

    // If no data returned but no error, return fallback or empty array
    if (fallbackData) {
      console.log(`No data from Supabase for: ${paginatedCacheKey}, using fallback data`);
      return fallbackData;
    }

    return [] as unknown as T;
  } catch (err) {
    console.error(`Error fetching ${paginatedCacheKey}:`, err);
    if (fallbackData) {
      console.log(`Error occurred, using fallback data for: ${paginatedCacheKey}`);
      return fallbackData;
    }
    throw err;
  }
}

/**
 * Creates a new item in a Supabase table
 * @param table The Supabase table
 * @param data The data to insert
 * @param cacheKeyToInvalidate Optional cache key pattern to invalidate
 */
export async function createItem<T>(
  table: 'ai_tools' | 'bookmarks' | string,
  data: any,
  cacheKeyToInvalidate?: string
): Promise<T> {
  try {
    const { data: result, error } = await supabase
      .from(table as any)
      .insert([data])
      .select()
      .single();

    if (error) {
      console.error(`Failed to create item in ${table}:`, error.message);
      throw new Error(`Failed to create item: ${error.message}`);
    }

    // Invalidate cache if needed
    if (cacheKeyToInvalidate) {
      clearCache(cacheKeyToInvalidate);
    }

    return result as T;
  } catch (err) {
    console.error(`Error creating item in ${table}:`, err);
    throw err;
  }
}

/**
 * Updates an item in a Supabase table
 * @param table The Supabase table
 * @param id The ID of the item to update
 * @param data The data to update
 * @param cacheKeyToInvalidate Optional cache key pattern to invalidate
 */
export async function updateItem<T>(
  table: 'ai_tools' | 'bookmarks' | string,
  id: string,
  data: any,
  cacheKeyToInvalidate?: string
): Promise<T> {
  try {
    const { data: result, error } = await supabase
      .from(table as any)
      .update(data)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error(`Failed to update item in ${table}:`, error.message);
      throw new Error(`Failed to update item: ${error.message}`);
    }

    // Invalidate cache if needed
    if (cacheKeyToInvalidate) {
      clearCache(cacheKeyToInvalidate);
    }

    return result as T;
  } catch (err) {
    console.error(`Error updating item in ${table}:`, err);
    throw err;
  }
}

/**
 * Deletes an item from a Supabase table
 * @param table The Supabase table
 * @param id The ID of the item to delete
 * @param cacheKeyToInvalidate Optional cache key pattern to invalidate
 */
export async function deleteItem(
  table: 'ai_tools' | 'bookmarks' | string,
  id: string,
  cacheKeyToInvalidate?: string
): Promise<void> {
  try {
    const { error } = await supabase
      .from(table as any)
      .delete()
      .eq('id', id);

    if (error) {
      console.error(`Failed to delete item from ${table}:`, error.message);
      throw new Error(`Failed to delete item: ${error.message}`);
    }

    // Invalidate cache if needed
    if (cacheKeyToInvalidate) {
      clearCache(cacheKeyToInvalidate);
    }
  } catch (err) {
    console.error(`Error deleting item from ${table}:`, err);
    throw err;
  }
}