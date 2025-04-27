import { supabase } from '@/lib/supabase';
import { AITool } from '@/types';

// Get all bookmarks for a user
export async function getUserBookmarks(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('bookmarks')
    .select('tool_id')
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Failed to fetch bookmarks: ${error.message}`);
  }

  return data?.map(bookmark => bookmark.tool_id) || [];
}

// Get all bookmarked tools for a user
export async function getBookmarkedTools(userId: string): Promise<AITool[]> {
  const { data, error } = await supabase
    .from('bookmarks')
    .select('ai_tools(*)')
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Failed to fetch bookmarked tools: ${error.message}`);
  }

  return data?.map(item => item.ai_tools) || [];
}

// Add a bookmark
export async function addBookmark(userId: string, toolId: string): Promise<void> {
  const { error } = await supabase
    .from('bookmarks')
    .insert([
      { user_id: userId, tool_id: toolId }
    ]);

  if (error) {
    throw new Error(`Failed to add bookmark: ${error.message}`);
  }
}

// Remove a bookmark
export async function removeBookmark(userId: string, toolId: string): Promise<void> {
  const { error } = await supabase
    .from('bookmarks')
    .delete()
    .eq('user_id', userId)
    .eq('tool_id', toolId);

  if (error) {
    throw new Error(`Failed to remove bookmark: ${error.message}`);
  }
}

// Check if a tool is bookmarked by a user
export async function isToolBookmarked(userId: string, toolId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('bookmarks')
    .select('id')
    .eq('user_id', userId)
    .eq('tool_id', toolId)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 is the error code for no rows returned
    throw new Error(`Failed to check bookmark: ${error.message}`);
  }

  return !!data;
}
