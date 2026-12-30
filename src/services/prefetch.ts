import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { dehydrate, QueryClient } from '@tanstack/react-query';
import { env, hasSupabasePublic } from '@/lib/env';
import {
  loadFacets,
  loadKindCounts,
  loadNewTools,
  loadToolsPage,
  PAGE_SIZE,
  toolKeys,
  type ToolsQuery,
} from '@/services/ai-tools';
import type { Database } from '@/types/database';
import type { AITool, Kind } from '@/types';

/** Everything the pages keep from the database. The admin API clears it after a change. */
export const TOOLS_TAG = 'tools';
const FIVE_MINUTES = 5 * 60;

// Signed out on purpose, because everybody gets the same pages
const db = hasSupabasePublic
  ? createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, next: { revalidate: FIVE_MINUTES, tags: [TOOLS_TAG] } }),
      },
    })
  : null;

interface Wanted {
  lists?: ToolsQuery[];
  /** The newest entries of every kind. */
  newest?: boolean;
  facets?: Kind[];
  counts?: ToolsQuery[];
}

/**
 * Loads what a page shows first, so that it arrives together with the page. What cannot be
 * loaded is left out, and the browser asks for it again.
 */
export async function prefetchTools({ lists = [], newest = false, facets = [], counts = [] }: Wanted) {
  const client = new QueryClient();
  if (db) {
    await Promise.all([
      ...lists.map(query =>
        client.prefetchInfiniteQuery({
          queryKey: toolKeys.list(query),
          queryFn: () => loadToolsPage(db, null, query),
          initialPageParam: null,
        })
      ),
      newest && client.prefetchQuery({ queryKey: toolKeys.new, queryFn: () => loadNewTools(db) }),
      ...facets.map(kind =>
        client.prefetchQuery({ queryKey: toolKeys.facets(kind), queryFn: () => loadFacets(db, kind) })
      ),
      ...counts.map(query =>
        client.prefetchQuery({ queryKey: toolKeys.counts(query), queryFn: () => loadKindCounts(db, query) })
      ),
    ]);
  }
  return dehydrate(client);
}

/** The first entries of a list, for structured data and /llms.txt. Empty when they cannot be loaded. */
export async function listTools(query: ToolsQuery, pageSize = PAGE_SIZE): Promise<AITool[]> {
  if (!db) return [];
  return loadToolsPage(db, null, query, pageSize).then(
    page => page.tools,
    () => []
  );
}
