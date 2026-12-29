import { supabase } from '@/lib/supabase';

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

export async function removeBookmark(userId: string, toolId: string): Promise<void> {
  const { error } = await supabase.from('bookmarks').delete().eq('user_id', userId).eq('tool_id', toolId);
  if (error) throw new Error(error.message);
}
