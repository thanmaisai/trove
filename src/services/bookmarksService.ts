import { supabase } from '@/lib/supabase';
import { inChunks, UUID } from '@/services/aiToolsService';

// Supabase never returns more rows than this at once
const ROW_LIMIT = 1000;

/** Ids of every tool the user has bookmarked. */
export async function getUserBookmarks(userId: string): Promise<string[]> {
  const ids: string[] = [];
  while (true) {
    let request = supabase.from('bookmarks').select('tool_id').eq('user_id', userId).order('tool_id').limit(ROW_LIMIT);
    if (ids.length > 0) request = request.gt('tool_id', ids[ids.length - 1]);
    const { data, error } = await request;
    if (error) throw new Error(error.message);
    ids.push(...data.map(bookmark => bookmark.tool_id));
    if (data.length < ROW_LIMIT) return ids;
  }
}

export async function addBookmark(userId: string, toolId: string): Promise<void> {
  const { error } = await supabase.from('bookmarks').insert([{ user_id: userId, tool_id: toolId }]);
  if (error) throw new Error(error.message);
}

/** Adds several bookmarks at once and returns how many of the tools exist. Existing bookmarks stay as they are. */
export async function addBookmarks(userId: string, toolIds: string[]): Promise<number> {
  // One deleted tool, or an id from the bundled list, would make the whole insert fail
  const tools = await inChunks(toolIds.filter(id => UUID.test(id)), async chunk => {
    const { data, error } = await supabase.from('ai_tools').select('id').in('id', chunk);
    if (error) throw new Error(error.message);
    return data;
  });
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
