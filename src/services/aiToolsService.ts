import { supabase, isSupabaseAvailable } from '@/lib/supabase';
import { AITool } from '@/types';
import { aiTools as localAiTools } from '@/data/tools';
import { logger } from '@/lib/logger';

export const PAGE_SIZE = 20;

export interface ToolsQuery {
  category?: string;
  search?: string;
}

export interface ToolsPage {
  tools: AITool[];
  total: number;
  hasMore: boolean;
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Commas, brackets, quotes and wildcards have a meaning in PostgREST filters
function sanitizeSearch(search: string): string {
  return search.replace(/[,()%*"\\{}]/g, ' ').trim();
}

function filterLocalTools({ category, search }: ToolsQuery): AITool[] {
  const q = search?.trim().toLowerCase();
  return localAiTools
    .filter(tool => !category || category === 'All' || tool.category === category)
    .filter(
      tool =>
        !q ||
        [tool.name, tool.description, tool.category, ...tool.tags].some(text => text.toLowerCase().includes(q))
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Fetches one page of tools. Uses the bundled list when Supabase is not
 * configured, and returns that whole list when the first page cannot be loaded.
 */
export async function getToolsPage(page: number, query: ToolsQuery = {}, pageSize = PAGE_SIZE): Promise<ToolsPage> {
  const from = page * pageSize;

  if (!isSupabaseAvailable) {
    const matches = filterLocalTools(query);
    return {
      tools: matches.slice(from, from + pageSize),
      total: matches.length,
      hasMore: from + pageSize < matches.length,
    };
  }

  let request = supabase.from('ai_tools').select('*', { count: 'exact' });
  if (query.category && query.category !== 'All') {
    request = request.eq('category', query.category);
  }
  const search = sanitizeSearch(query.search ?? '');
  if (search) {
    request = request.or(
      `name.ilike.%${search}%,description.ilike.%${search}%,category.ilike.%${search}%,tags.cs.{"${search}"}`
    );
  }

  const { data, count, error } = await request
    .order('name')
    .order('id')
    .range(from, from + pageSize - 1);

  if (error) {
    // Later pages must not mix bundled tools into a list that came from the database
    if (page > 0) throw new Error(error.message);
    logger.warn('Supabase error, using bundled tools:', error.message);
    const matches = filterLocalTools(query);
    return { tools: matches, total: matches.length, hasMore: false };
  }

  const total = count ?? data.length;
  return { tools: data, total, hasMore: from + data.length < total };
}

/** Fetches specific tools, for example a user's bookmarks. */
export async function getToolsByIds(ids: string[]): Promise<AITool[]> {
  const localMatches = localAiTools.filter(tool => ids.includes(tool.id));
  // Bookmarks saved from the bundled list hold ids that are not UUIDs
  const databaseIds = ids.filter(id => UUID.test(id));
  if (!isSupabaseAvailable || databaseIds.length === 0) return localMatches;

  const { data, error } = await supabase.from('ai_tools').select('*').in('id', databaseIds).order('name');
  if (error) throw new Error(error.message);
  return [...data, ...localMatches];
}

export async function getAllCategories(): Promise<string[]> {
  const localCategories = () => [...new Set(localAiTools.map(tool => tool.category))].sort();
  if (!isSupabaseAvailable) return localCategories();

  const { data, error } = await supabase.from('ai_tools').select('category').order('category');
  if (error) {
    logger.warn('Supabase error, using bundled categories:', error.message);
    return localCategories();
  }
  return [...new Set(data.map(row => row.category))];
}
