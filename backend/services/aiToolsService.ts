import { AITool } from '../../src/types';
import { extractDomain, getFaviconUrl } from '../lib/favicon';
import { aiTools as localAiTools } from '../../src/data/tools';
import {
  fetchFromSupabase,
  createItem,
  updateItem,
  deleteItem,
  clearCache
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

/**
 * Fetch all AI tools from Supabase with fallback to local data
 */
export async function getAllAITools(): Promise<AITool[]> {
  return fetchFromSupabase<AITool[]>(
    AI_TOOLS_TABLE,
    (builder) => builder.select('*').order('name'),
    CACHE_KEYS.ALL_TOOLS,
    enhanceLocalTools(localAiTools)
  );
}



/**
 * Fetch AI tools by category with fallback to local data
 */
export async function getAIToolsByCategory(category: string): Promise<AITool[]> {
  const filteredLocalTools = localAiTools.filter(tool => tool.category === category);

  return fetchFromSupabase<AITool[]>(
    AI_TOOLS_TABLE,
    (builder) => builder.select('*').eq('category', category).order('name'),
    `${CACHE_KEYS.CATEGORY}${category}`,
    enhanceLocalTools(filteredLocalTools)
  );
}

/**
 * Search AI tools by name, description, or tags with fallback to local data
 */
export async function searchAITools(query: string): Promise<AITool[]> {
  // Helper function to search local tools
  function searchLocalTools(searchQuery: string): AITool[] {
    const lowerQuery = searchQuery.toLowerCase();
    const filteredTools = localAiTools.filter(tool => {
      // Search in name
      if (tool.name.toLowerCase().includes(lowerQuery)) {
        return true;
      }
      // Search in description
      if (tool.description.toLowerCase().includes(lowerQuery)) {
        return true;
      }
      // Search in tags
      if (tool.tags && tool.tags.some(tag => tag.toLowerCase().includes(lowerQuery))) {
        return true;
      }
      return false;
    });
    return enhanceLocalTools(filteredTools);
  }

  return fetchFromSupabase<AITool[]>(
    AI_TOOLS_TABLE,
    (builder) => builder
      .select('*')
      .or(`name.ilike.%${query}%,description.ilike.%${query}%,tags.cs.{${query}}`)
      .order('name'),
    `${CACHE_KEYS.SEARCH}${query}`,
    searchLocalTools(query)
  );
}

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