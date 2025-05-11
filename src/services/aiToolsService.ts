import { supabase } from '@/lib/supabase';
import { AITool } from '@/types';
import { extractDomain, getFaviconUrl } from '@/lib/favicon';
import { aiTools as localAiTools } from '@/data/tools';

// Fetch all AI tools from Supabase with fallback to local data
export async function getAllAITools(): Promise<AITool[]> {
  try {
    // Try to fetch from Supabase first
    const { data, error } = await supabase
      .from('ai_tools')
      .select('*')
      .order('name');

    // If there's an error or no data, log it and use local data
    if (error) {
      console.error('Supabase error:', error.message);
      console.log('Falling back to local data');
      return enhanceLocalTools(localAiTools);
    }

    // If we got data from Supabase, return it
    if (data && data.length > 0) {
      console.log(`Successfully fetched ${data.length} tools from Supabase`);
      return data;
    }

    // If no data from Supabase, use local data
    console.log('No data from Supabase, using local data');
    return enhanceLocalTools(localAiTools);
  } catch (err) {
    // If any error occurs during the fetch, use local data
    console.error('Error fetching from Supabase:', err);
    console.log('Falling back to local data due to error');
    return enhanceLocalTools(localAiTools);
  }
}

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

// Fetch AI tools by category with fallback to local data
export async function getAIToolsByCategory(category: string): Promise<AITool[]> {
  try {
    // Try to fetch from Supabase first
    const { data, error } = await supabase
      .from('ai_tools')
      .select('*')
      .eq('category', category)
      .order('name');

    // If there's an error, log it and use local data
    if (error) {
      console.error('Supabase error fetching category:', error.message);
      console.log(`Falling back to local data for category: ${category}`);
      // Filter local data by category
      const filteredTools = localAiTools.filter(tool => tool.category === category);
      return enhanceLocalTools(filteredTools);
    }

    // If we got data from Supabase, return it
    if (data && data.length > 0) {
      return data;
    }

    // If no data from Supabase, use local data
    console.log(`No data from Supabase for category: ${category}, using local data`);
    const filteredTools = localAiTools.filter(tool => tool.category === category);
    return enhanceLocalTools(filteredTools);
  } catch (err) {
    // If any error occurs during the fetch, use local data
    console.error('Error fetching category from Supabase:', err);
    console.log(`Falling back to local data for category: ${category}`);
    const filteredTools = localAiTools.filter(tool => tool.category === category);
    return enhanceLocalTools(filteredTools);
  }
}

// Search AI tools by name, description, or tags with fallback to local data
export async function searchAITools(query: string): Promise<AITool[]> {
  try {
    // Try to fetch from Supabase first
    const { data, error } = await supabase
      .from('ai_tools')
      .select('*')
      .or(`name.ilike.%${query}%,description.ilike.%${query}%,tags.cs.{${query}}`)
      .order('name');

    // If there's an error, log it and use local data
    if (error) {
      console.error('Supabase error searching:', error.message);
      console.log(`Falling back to local data for search: ${query}`);
      // Search local data
      return searchLocalTools(query);
    }

    // If we got data from Supabase, return it
    if (data && data.length > 0) {
      return data;
    }

    // If no data from Supabase, use local data
    console.log(`No search results from Supabase for: ${query}, using local data`);
    return searchLocalTools(query);
  } catch (err) {
    // If any error occurs during the fetch, use local data
    console.error('Error searching Supabase:', err);
    console.log(`Falling back to local data for search: ${query}`);
    return searchLocalTools(query);
  }
}

// Helper function to search local tools
function searchLocalTools(query: string): AITool[] {
  const lowerQuery = query.toLowerCase();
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

// Add a new AI tool with better error handling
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

  try {
    const { data, error } = await supabase
      .from('ai_tools')
      .insert([{ ...tool, favicon }])
      .select()
      .single();

    if (error) {
      console.error('Failed to add AI tool to Supabase:', error.message);
      throw new Error(`Failed to add AI tool: ${error.message}`);
    }

    return data;
  } catch (err) {
    console.error('Error adding AI tool:', err);
    throw err; // Re-throw to let the caller handle it
  }
}

// Update an existing AI tool with better error handling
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

  try {
    const { data, error } = await supabase
      .from('ai_tools')
      .update(updatedTool)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Failed to update AI tool in Supabase:', error.message);
      throw new Error(`Failed to update AI tool: ${error.message}`);
    }

    return data;
  } catch (err) {
    console.error('Error updating AI tool:', err);
    throw err; // Re-throw to let the caller handle it
  }
}

// Delete an AI tool with better error handling
export async function deleteAITool(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('ai_tools')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Failed to delete AI tool from Supabase:', error.message);
      throw new Error(`Failed to delete AI tool: ${error.message}`);
    }
  } catch (err) {
    console.error('Error deleting AI tool:', err);
    throw err; // Re-throw to let the caller handle it
  }
}
