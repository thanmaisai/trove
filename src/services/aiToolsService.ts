import { supabase } from '@/lib/supabase';
import { AITool } from '@/types';
import { extractDomain, getFaviconUrl } from '@/lib/favicon';

// Fetch all AI tools from Supabase
export async function getAllAITools(): Promise<AITool[]> {
  const { data, error } = await supabase
    .from('ai_tools')
    .select('*')
    .order('name');

  if (error) {
    throw new Error(`Failed to fetch AI tools: ${error.message}`);
  }

  return data || [];
}

// Fetch AI tools by category
export async function getAIToolsByCategory(category: string): Promise<AITool[]> {
  const { data, error } = await supabase
    .from('ai_tools')
    .select('*')
    .eq('category', category)
    .order('name');

  if (error) {
    throw new Error(`Failed to fetch AI tools by category: ${error.message}`);
  }

  return data || [];
}

// Search AI tools by name, description, or tags
export async function searchAITools(query: string): Promise<AITool[]> {
  const { data, error } = await supabase
    .from('ai_tools')
    .select('*')
    .or(`name.ilike.%${query}%,description.ilike.%${query}%,tags.cs.{${query}}`)
    .order('name');

  if (error) {
    throw new Error(`Failed to search AI tools: ${error.message}`);
  }

  return data || [];
}

// Add a new AI tool
export async function addAITool(tool: Omit<AITool, 'id' | 'favicon'>): Promise<AITool> {
  // Get favicon URL if URL is provided
  let favicon = null;
  try {
    if (tool && tool.url && typeof tool.url === 'string') {
      const domain = extractDomain(tool.url);
      if (domain) {
        // Use Clearbit for favicon
        favicon = getFaviconUrl(domain);
      }
    }
  } catch {
    // Silent fail - will use null favicon
  }

  const { data, error } = await supabase
    .from('ai_tools')
    .insert([{ ...tool, favicon }])
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to add AI tool: ${error.message}`);
  }

  return data;
}

// Update an existing AI tool
export async function updateAITool(id: string, tool: Partial<AITool>): Promise<AITool> {
  // If URL changed, get new favicon
  let updatedTool = { ...tool };

  try {
    if (tool && tool.url && typeof tool.url === 'string') {
      const domain = extractDomain(tool.url);
      if (domain) {
        // Use Clearbit for favicon
        updatedTool.favicon = getFaviconUrl(domain);
      }
    }
  } catch {
    // Silent fail - will keep existing favicon
  }

  const { data, error } = await supabase
    .from('ai_tools')
    .update(updatedTool)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update AI tool: ${error.message}`);
  }

  return data;
}

// Delete an AI tool
export async function deleteAITool(id: string): Promise<void> {
  const { error } = await supabase
    .from('ai_tools')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Failed to delete AI tool: ${error.message}`);
  }
}
