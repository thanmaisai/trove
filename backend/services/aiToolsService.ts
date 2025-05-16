import { AITool } from '../../src/types';
import { extractDomain, getFaviconUrl } from '../lib/favicon';
import { aiTools as localAiTools } from '../../src/data/tools';
import {
  fetchFromSupabase,
  createItem,
  updateItem,
  deleteItem,
  clearCache,
  PaginationOptions,
  supabase
} from '../lib/api-client';

// Table name constant to avoid typos
const AI_TOOLS_TABLE = 'ai_tools';

// Cache key prefixes
const CACHE_KEYS = {
  ALL_TOOLS: 'all_tools',
  CATEGORY: 'category_',
  SEARCH: 'search_',
};

// Helper function to enhance local tools with favicons
function enhanceLocalTools(tools: AITool[]): AITool[] {
  return tools.map(tool => {
    // Add favicon if not present
    if (!tool.favicon && tool.url) {
      try {
        const domain = extractDomain(tool.url);
        if (domain) {
          // Set favicon URL - the Favicon component will handle fallbacks
          tool.favicon = getFaviconUrl(domain);
        }
      } catch {
        // Silent fail - will use null favicon
        // The Favicon component will handle fallbacks
      }
    }
    return tool;
  });
}

// getAllAITools function has been removed to prevent fetching all data at once
// Use getPaginatedAITools instead for better performance

/**
 * Fetch AI tools with pagination
 * @param page Page number (0-based)
 * @param pageSize Number of items per page
 * @param category Optional category filter
 * @param searchQuery Optional search query
 */
export async function getPaginatedAITools(
  page: number = 0,
  pageSize: number = 10,
  category?: string,
  searchQuery?: string
): Promise<AITool[]> {
  console.log(`getPaginatedAITools called with page=${page}, pageSize=${pageSize}, category=${category}, searchQuery=${searchQuery}`);

  // Create a unique cache key for this pagination request
  // We want to avoid caching pagination requests to ensure fresh data
  const uniqueCacheKey = `paginated_tools_${page}_${pageSize}_${Date.now()}`;

  // Create pagination options
  const pagination: PaginationOptions = {
    page,
    pageSize
  };

  // Determine the appropriate fallback data based on filters
  let fallbackData: AITool[] = enhanceLocalTools(localAiTools);
  console.log(`Total fallback data items: ${fallbackData.length}`);

  if (category && category !== 'All') {
    fallbackData = fallbackData.filter(tool =>
      tool.category.toLowerCase() === category.toLowerCase()
    );
    console.log(`After category filter (${category}): ${fallbackData.length} items`);
  }

  if (searchQuery) {
    const lowerQuery = searchQuery.toLowerCase();
    fallbackData = fallbackData.filter(tool => {
      return (
        tool.name.toLowerCase().includes(lowerQuery) ||
        tool.description.toLowerCase().includes(lowerQuery) ||
        (tool.tags && tool.tags.some(tag => tag.toLowerCase().includes(lowerQuery)))
      );
    });
    console.log(`After search filter (${searchQuery}): ${fallbackData.length} items`);
  }

  // Apply pagination to fallback data
  const startIndex = page * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedFallbackData = fallbackData.slice(startIndex, endIndex);
  console.log(`Paginated fallback data: ${paginatedFallbackData.length} items (page ${page}, size ${pageSize})`);

  // Build the query based on filters
  try {
    const result = await fetchFromSupabase<AITool[]>(
      AI_TOOLS_TABLE,
      (builder) => {
        let query = builder.select('*');

        // Apply category filter
        if (category && category !== 'All') {
          query = query.eq('category', category);
        }

        // Apply search filter
        if (searchQuery) {
          query = query.or(
            `name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,tags.cs.{${searchQuery}}`
          );
        }

        // Apply range for pagination
        query = query.range(startIndex, endIndex - 1);

        // Apply ordering
        return query.order('name');
      },
      uniqueCacheKey, // Use a unique cache key to avoid caching
      paginatedFallbackData,
      0, // Set TTL to 0 to disable caching
      pagination
    );

    console.log(`Fetched ${result.length} items from Supabase for page ${page}`);
    return result;
  } catch (error) {
    console.error('Error in getPaginatedAITools:', error);
    console.log('Returning fallback data due to error');
    return paginatedFallbackData;
  }
}



// getAIToolsByCategory function has been removed to prevent fetching all data at once
// Use getPaginatedAITools with a category filter instead for better performance

// searchAITools function has been removed to prevent fetching all data at once
// Use getPaginatedAITools with a search query instead for better performance

/**
 * Add a new AI tool with better error handling
 */
export async function addAITool(tool: Omit<AITool, 'id' | 'favicon'>): Promise<AITool> {
  // Get favicon URL if URL is provided
  let favicon = null;
  try {
    if (tool && tool.url && typeof tool.url === 'string') {
      const domain = extractDomain(tool.url);
      if (domain) {
        // Use Clearbit for favicon - the Favicon component will handle fallbacks
        favicon = getFaviconUrl(domain);
      }
    }
  } catch (err) {
    console.warn('Failed to get favicon:', err);
    // Silent fail - will use null favicon
    // The Favicon component will handle fallbacks
  }

  // Invalidate all caches when adding a new tool
  const result = await createItem<AITool>(
    AI_TOOLS_TABLE,
    { ...tool, favicon },
    'ai_tools' // This will invalidate all ai_tools related caches
  );

  return result;
}

/**
 * Update an existing AI tool with better error handling
 */
export async function updateAITool(id: string, tool: Partial<AITool>): Promise<AITool> {
  // If URL changed, get new favicon
  const updatedTool = { ...tool };

  try {
    if (tool && tool.url && typeof tool.url === 'string') {
      const domain = extractDomain(tool.url);
      if (domain) {
        // Use Clearbit for favicon - the Favicon component will handle fallbacks
        updatedTool.favicon = getFaviconUrl(domain);
      }
    }
  } catch (err) {
    console.warn('Failed to update favicon:', err);
    // Silent fail - will keep existing favicon
    // The Favicon component will handle fallbacks
  }

  // Invalidate all caches when updating a tool
  const result = await updateItem<AITool>(
    AI_TOOLS_TABLE,
    id,
    updatedTool,
    'ai_tools' // This will invalidate all ai_tools related caches
  );

  return result;
}

/**
 * Delete an AI tool with better error handling
 */
export async function deleteAITool(id: string): Promise<void> {
  // Invalidate all caches when deleting a tool
  await deleteItem(
    AI_TOOLS_TABLE,
    id,
    'ai_tools' // This will invalidate all ai_tools related caches
  );
}

/**
 * Clear all AI tools cache
 */
export function clearAIToolsCache(): void {
  clearCache('ai_tools');
}

/**
 * Get all unique categories without fetching all tools
 * This is more efficient than fetching all tools just to get categories
 */
export async function getAllCategories(): Promise<string[]> {
  try {
    // Try to get distinct categories from Supabase
    const { data, error } = await supabase
      .from(AI_TOOLS_TABLE)
      .select('category')
      .order('category');

    if (error) {
      console.error('Error fetching categories:', error);
      // Fallback to local data
      return [...new Set(localAiTools.map(tool => tool.category))];
    }

    // Extract unique categories from the response
    return [...new Set(data.map(item => item.category))];
  } catch (err) {
    console.error('Error in getAllCategories:', err);
    // Fallback to local data
    return [...new Set(localAiTools.map(tool => tool.category))];
  }
}

/**
 * Get the total count of AI tools (for pagination)
 * @param category Optional category filter
 * @param searchQuery Optional search query
 */
export async function getAIToolsCount(
  category?: string,
  searchQuery?: string
): Promise<number> {
  // Create a cache key based on the filters
  let cacheKey = `${CACHE_KEYS.ALL_TOOLS}_count`;

  // Apply category filter if provided
  if (category && category !== 'All') {
    cacheKey = `${CACHE_KEYS.CATEGORY}${category}_count`;
  }

  // Apply search filter if provided
  if (searchQuery) {
    cacheKey = `${CACHE_KEYS.SEARCH}${searchQuery}_count`;
  }

  // Determine the appropriate fallback count based on filters
  let fallbackCount = localAiTools.length;

  if (category && category !== 'All') {
    fallbackCount = localAiTools.filter(tool =>
      tool.category.toLowerCase() === category.toLowerCase()
    ).length;
  }

  if (searchQuery) {
    const lowerQuery = searchQuery.toLowerCase();
    fallbackCount = localAiTools.filter(tool => {
      return (
        tool.name.toLowerCase().includes(lowerQuery) ||
        tool.description.toLowerCase().includes(lowerQuery) ||
        (tool.tags && tool.tags.some(tag => tag.toLowerCase().includes(lowerQuery)))
      );
    }).length;
  }

  try {
    // Build the query based on filters
    const { count, error } = await supabase
      .from(AI_TOOLS_TABLE)
      .select('*', { count: 'exact', head: true })
      .then(result => {
        // Apply filters to the count query
        let query = supabase.from(AI_TOOLS_TABLE).select('*', { count: 'exact', head: true });

        // Apply category filter
        if (category && category !== 'All') {
          query = query.eq('category', category);
        }

        // Apply search filter
        if (searchQuery) {
          query = query.or(
            `name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,tags.cs.{${searchQuery}}`
          );
        }

        return query;
      });

    if (error) {
      console.error('Error getting count:', error);
      return fallbackCount;
    }

    return count || fallbackCount;
  } catch (err) {
    console.error('Error getting count:', err);
    return fallbackCount;
  }
}