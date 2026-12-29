import { supabase } from '@/lib/supabase';
import { UUID } from '@/services/aiToolsService';

/** Ids of every tool the user has bookmarked. */
export async function getUserBookmarks(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from('bookmarks').select('tool_id').eq('user_id', userId);
  if (error) throw new Error(error.message);
  return data.map(bookmark => bookmark.tool_id);
}

export async function addBookmark(userId: string, toolId: string): Promise<void> {
  const { error } = await supabase.from('bookmarks').insert([{ user_id: userId, tool_id: toolId }]);
  if (error) throw new Error(error.message);
}

/** Adds several bookmarks at once and returns how many of the tools exist. Existing bookmarks stay as they are. */
export async function addBookmarks(userId: string, toolIds: string[]): Promise<number> {
  // One deleted tool, or an id from the bundled list, would make the whole insert fail
  const { data: tools, error: toolsError } = await supabase
    .from('ai_tools')
    .select('id')
    .in('id', toolIds.filter(id => UUID.test(id)));
  if (toolsError) throw new Error(toolsError.message);
  if (tools.length === 0) return 0;

  const { error } = await supabase.from('bookmarks').upsert(
    tools.map(tool => ({ user_id: userId, tool_id: tool.id })),
    { onConflict: 'user_id,tool_id', ignoreDuplicates: true }
  );
  if (error) throw new Error(error.message);
  return tools.length;
}

export async function removeBookmark(userId: string, toolId: string): Promise<void> {
  const { error } = await supabase.from('bookmarks').delete().eq('user_id', userId).eq('tool_id', toolId);
  if (error) throw new Error(error.message);
}
