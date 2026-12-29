import { supabase, isSupabaseAvailable } from '@/lib/supabase';
import type { AITool, Kind } from '@/types';
import { aiTools as localAiTools } from '@/data/tools';
import { ALL_KINDS, type Facet, FILTERS, KIND_LIST, pricesWithLabel } from '@/lib/kinds';
import { logger } from '@/lib/logger';

export const PAGE_SIZE = 20;

export interface ToolsQuery {
  /** Leave out to look through everything. */
  kind?: Kind;
  category?: string;
  search?: string;
  /** Only the developer's favorites, and of every kind. */
  favorites?: boolean;
  /** Chosen values of the filters in lib/kinds.ts, by param. */
  filters?: Record<string, string>;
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

/** Kinds that the search asks for by name. Not apps, because the word would match every one of them. */
function kindsNamed(search: string): Kind[] {
  const q = search.toLowerCase();
  if (q.length < 3) return [];
  return (['mcp', 'skill'] as const).filter(kind => `${kind === 'mcp' ? 'mcp server' : 'skill'}s`.startsWith(q));
}

function filterLocalTools({ kind, category, search, favorites, filters = {} }: ToolsQuery): AITool[] {
  const q = search?.trim().toLowerCase() ?? '';
  const kinds = kindsNamed(q);
  return localAiTools
    .filter(tool => (kind ? tool.kind === kind : favorites || KIND_LIST.includes(tool.kind)))
    .filter(tool => !favorites || tool.is_favorite)
    .filter(tool => !category || tool.category === category)
    .filter(tool =>
      FILTERS[tool.kind].every(({ param, value, matches }) => filters[param] !== value || matches(tool))
    )
    .filter(
      tool =>
        !q ||
        kinds.includes(tool.kind) ||
        [tool.name, tool.description, tool.category, tool.author, tool.format, ...tool.tags].some(text =>
          text?.toLowerCase().includes(q)
        )
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The conditions of a query, for a request to the database. */
function selectTools(query: ToolsQuery, options: { count: 'exact'; head?: boolean }) {
  let request = supabase.from('ai_tools').select('*', options);
  if (query.kind) request = request.eq('kind', query.kind);
  // Websites are no part of the directory, only of the favorites
  else if (!query.favorites) request = request.in('kind', KIND_LIST);
  if (query.favorites) request = request.eq('is_favorite', true);
  if (query.category) request = request.eq('category', query.category);

  const { price, student, runs, account, format } = query.filters ?? {};
  if (price) request = request.in('pricing', pricesWithLabel(price));
  if (student) request = request.not('student_offer', 'is', null);
  if (runs === 'online') request = request.not('address', 'is', null);
  if (runs === 'local') request = request.not('command', 'is', null);
  // An entry without a setup says nothing about accounts either
  if (account) request = request.is('sign_in', null).or('address.not.is.null,command.not.is.null');
  if (format === 'Prompt' || format === 'Skill') request = request.eq('format', format);

  const search = sanitizeSearch(query.search ?? '');
  if (search) {
    const columns = ['name', 'description', 'category', 'author', 'format'];
    request = request.or(
      [
        ...columns.map(column => `${column}.ilike.%${search}%`),
        `tags.cs.{"${search}"}`,
        ...kindsNamed(search).map(kind => `kind.eq.${kind}`),
      ].join(',')
    );
  }
  return request;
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

  const { data, count, error } = await selectTools(query, { count: 'exact' })
    .order('name')
    .order('id')
    .range(from, from + pageSize - 1);

  if (error) {
    // Later pages must not mix bundled tools into a list that came from the database
    if (page > 0) throw new Error(error.message, { cause: error });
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
  if (error) throw new Error(error.message, { cause: error });
  return [...data, ...localMatches];
}

/** How many entries of each kind match a search. */
export async function getKindCounts(search = ''): Promise<Record<Kind, number>> {
  const counts = await Promise.all(
    KIND_LIST.map(async kind => {
      const local = () => filterLocalTools({ kind, search }).length;
      if (!isSupabaseAvailable) return local();
      const { count, error } = await selectTools({ kind, search }, { count: 'exact', head: true });
      return error ? local() : (count ?? 0);
    })
  );
  return Object.fromEntries(KIND_LIST.map((kind, index) => [kind, counts[index]])) as Record<Kind, number>;
}

/** The kinds that the developer's favorites include. */
export async function getFavoriteKinds(): Promise<Kind[]> {
  if (!isSupabaseAvailable) return [];
  const { data, error } = await supabase.from('ai_tools').select('kind').eq('is_favorite', true);
  if (error) throw new Error(error.message, { cause: error });
  return ALL_KINDS.filter(kind => data.some(tool => tool.kind === kind));
}

/** The values to filter by for every entry of a kind, so the page only offers filters that match something. */
export async function getFacets(kind: Kind): Promise<Facet[]> {
  const local = () => localAiTools.filter(tool => tool.kind === kind);
  if (!isSupabaseAvailable) return local();

  const { data, error } = await supabase
    .from('ai_tools')
    .select('category, pricing, student_offer, address, command, sign_in, format')
    .eq('kind', kind);
  if (error) {
    logger.warn('Supabase error, using bundled filters:', error.message);
    return local();
  }
  return data;
}
