import { AITool } from '../../src/types';
import {
  fetchFromSupabase,
  createItem,
  deleteItem
} from '../lib/api-client';

// Table name constant to avoid typos
const BOOKMARKS_TABLE = 'bookmarks';

// Cache key prefixes
const CACHE_KEYS = {
  USER_BOOKMARKS: 'user_bookmarks_',
  BOOKMARKED_TOOLS: 'bookmarked_tools_',
};

/**
 * Get all bookmarks for a user
 */
export async function getUserBookmarks(userId: string): Promise<string[]> {
  const data = await fetchFromSupabase<any[]>(
    BOOKMARKS_TABLE,
    (builder) => builder.select('tool_id').eq('user_id', userId),
    `${CACHE_KEYS.USER_BOOKMARKS}${userId}`
  );

  return data?.map(bookmark => bookmark.tool_id) || [];
}

/**
 * Get bookmarked tools for a user with pagination
 * @param userId The user ID
 * @param page The page number (0-based)
 * @param pageSize The number of items per page
 */
export async function getBookmarkedTools(
  userId: string,
  page: number = 0,
  pageSize: number = 10
): Promise<AITool[]> {
  // Calculate range for pagination
  const startIndex = page * pageSize;
  const endIndex = startIndex + pageSize - 1;

  // Create a unique cache key that includes pagination info
  const cacheKey = `${CACHE_KEYS.BOOKMARKED_TOOLS}${userId}_page${page}_size${pageSize}`;

  const data = await fetchFromSupabase<any[]>(
    BOOKMARKS_TABLE,
    (builder) => builder
      .select('ai_tools(*)')
      .eq('user_id', userId)
      .range(startIndex, endIndex),
    cacheKey,
    [],
    0 // Set TTL to 0 to avoid caching paginated results
  );

  return data?.map(item => item.ai_tools).filter(Boolean) || [];
}

/**
 * Add a bookmark
 */
export async function addBookmark(userId: string, toolId: string): Promise<void> {
  await createItem(
    BOOKMARKS_TABLE,
    { user_id: userId, tool_id: toolId },
    `${CACHE_KEYS.USER_BOOKMARKS}${userId}`
  );
}

/**
 * Remove a bookmark
 * Note: We're using a custom query here since deleteItem only supports deleting by ID
 */
export async function removeBookmark(userId: string, toolId: string): Promise<void> {
  await fetchFromSupabase(
    BOOKMARKS_TABLE,
    (builder) => builder.delete().eq('user_id', userId).eq('tool_id', toolId),
    `delete_${CACHE_KEYS.USER_BOOKMARKS}${userId}_${toolId}`,
    null
  );

  // Invalidate the cache for this user's bookmarks
  await fetchFromSupabase(
    BOOKMARKS_TABLE,
    (builder) => builder.select('*').limit(1), // Dummy query to invalidate cache
    `${CACHE_KEYS.USER_BOOKMARKS}${userId}`,
    null,
    0 // Set TTL to 0 to force cache invalidation
  );
}

/**
 * Check if a tool is bookmarked by a user
 */
export async function isToolBookmarked(userId: string, toolId: string): Promise<boolean> {
  try {
    const data = await fetchFromSupabase<any[]>(
      BOOKMARKS_TABLE,
      (builder) => builder.select('id').eq('user_id', userId).eq('tool_id', toolId),
      `is_bookmarked_${userId}_${toolId}`
    );

    return data && data.length > 0;
  } catch (error) {
    // If the error is because no rows were found, return false
    if (error instanceof Error && error.message.includes('PGRST116')) {
      return false;
    }
    throw error;
  }
}
