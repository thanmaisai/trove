import { supabase, isSupabaseAvailable } from '@/lib/supabase';
import type { AITool, Kind } from '@/types';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, ToolConditions } from '@/types/database';
import { aiTools as localAiTools } from '@/data/tools';
import { type Facet, FILTERS, KIND_LIST, pricesWithLabel } from '@/lib/kinds';
import { logger } from '@/lib/logger';
import { type Cursor, TOOL_COLUMNS, toPage } from '@/lib/paging';

export const PAGE_SIZE = 20;
/** How many entries a section of the home page shows. */
export const SHELF_SIZE = 6;

export interface ToolsQuery {
  /** Leave out to look through everything. */
  kind?: Kind;
  category?: string;
  search?: string;
  /** Only the developer's favorites, and of every kind. */
  favorites?: boolean;
  /** Chosen values of the filters in lib/kinds.ts, by param. */
  filters?: Record<string, string>;
  /** Newest first unless set. A search always shows the best names first. */
  sort?: 'name';
}

export interface ToolsPage {
  tools: AITool[];
  /** Where the next page starts, or null after the last one. */
  next: Cursor | null;
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

/** A query as the database reads it. Leaves out what is empty, so equal queries share one cached answer. */
export function toConditions({ kind, category, search, favorites, filters = {}, sort }: ToolsQuery): ToolConditions {
  const { price, student, runs, account, format } = filters;
  const words = search?.trim();
  return {
    ...(kind && { kind }),
    ...(category && { category }),
    ...(words && { search: words }),
    ...(!words && !sort && { sort: 'newest' }),
    ...(favorites && { favorites }),
    ...(price && { prices: pricesWithLabel(price) }),
    ...(student && { student: true }),
    ...(runs && { runs }),
    ...(account && { account: true }),
    ...(format && { format }),
  };
}

type Client = SupabaseClient<Database>;

/** One page of tools from the database. */
export async function loadToolsPage(
  db: Client,
  after: Cursor | null,
  query: ToolsQuery,
  pageSize = PAGE_SIZE,
  signal = new AbortController().signal
): Promise<ToolsPage> {
  const conditions = toConditions(query);
  const { data, error } = await db
    .rpc('search_tools', {
      query: conditions,
      page_size: pageSize + 1,
      ...(after && { after_value: after.value, after_id: after.id }),
    })
    .select(TOOL_COLUMNS)
    .abortSignal(signal)
    .overrideTypes<AITool[], { merge: false }>();
  if (error) throw new Error(error.message, { cause: error });
  return toPage(data, pageSize, tool => (conditions.sort === 'newest' ? tool.created_at! : tool.name));
}

/**
 * Fetches one page of tools. Uses the bundled list when Supabase is not
 * configured, and returns that whole list when the first page cannot be loaded.
 */
export async function getToolsPage(
  after: Cursor | null,
  query: ToolsQuery = {},
  pageSize = PAGE_SIZE,
  signal?: AbortSignal
): Promise<ToolsPage> {
  if (!isSupabaseAvailable) {
    const matches = filterLocalTools(query);
    const start = after ? matches.findIndex(tool => tool.id === after.id) + 1 : 0;
    return toPage(matches.slice(start, start + pageSize + 1), pageSize, tool => tool.name);
  }

  try {
    return await loadToolsPage(supabase, after, query, pageSize, signal);
  } catch (error) {
    // Later pages must not mix bundled tools into a list that came from the database
    if (after || signal?.aborted) throw error;
    logger.warn('Supabase error, using bundled tools:', error);
    return { tools: filterLocalTools(query), next: null };
  }
}

const WEEK = 7 * 24 * 60 * 60 * 1000;
// Fewer than this would leave the section of the home page almost empty
const ENOUGH_FOR_A_WEEK = 3;

export interface NewTools {
  tools: AITool[];
  /** False in a quiet week, when the entries can be older. */
  isThisWeek: boolean;
}

/** Takes turns between the kinds, so adding many of one kind does not hide the others. */
function mixNew(newestByKind: AITool[][]): NewTools {
  const mixed = Array.from({ length: SHELF_SIZE }, (_, place) => newestByKind.flatMap(tools => tools[place] ?? []))
    .flat()
    // The bundled entries have no date, so nobody can say that they are new
    .filter(tool => tool.created_at);
  const thisWeek = mixed.filter(tool => Date.now() - Date.parse(tool.created_at!) < WEEK);
  const isThisWeek = thisWeek.length >= ENOUGH_FOR_A_WEEK;
  return { tools: (isThisWeek ? thisWeek : mixed).slice(0, SHELF_SIZE), isThisWeek };
}

export async function loadNewTools(db: Client): Promise<NewTools> {
  const pages = await Promise.all(KIND_LIST.map(kind => loadToolsPage(db, null, { kind }, SHELF_SIZE)));
  return mixNew(pages.map(page => page.tools));
}

/** The newest entries of the directory, of every kind. */
export async function getNewTools(signal?: AbortSignal): Promise<NewTools> {
  const pages = await Promise.all(KIND_LIST.map(kind => getToolsPage(null, { kind }, SHELF_SIZE, signal)));
  return mixNew(pages.map(page => page.tools));
}

// Ids travel in the address of a request, and an address can only be so long
const IDS_PER_REQUEST = 100;

export function inChunks<T>(ids: string[], load: (chunk: string[]) => Promise<T[]>): Promise<T[]> {
  const chunks = Array.from({ length: Math.ceil(ids.length / IDS_PER_REQUEST) }, (_, index) =>
    ids.slice(index * IDS_PER_REQUEST, (index + 1) * IDS_PER_REQUEST)
  );
  return Promise.all(chunks.map(load)).then(results => results.flat());
}

/** Fetches specific tools, for example a user's bookmarks. */
export async function getToolsByIds(ids: string[]): Promise<AITool[]> {
  const localMatches = localAiTools.filter(tool => ids.includes(tool.id));
  // Bookmarks saved from the bundled list hold ids that are not UUIDs
  const databaseIds = ids.filter(id => UUID.test(id));
  if (!isSupabaseAvailable || databaseIds.length === 0) return localMatches;

  const tools = await inChunks(databaseIds, async chunk => {
    const { data, error } = await supabase
      .from('ai_tools')
      .select(TOOL_COLUMNS)
      .in('id', chunk)
      .overrideTypes<AITool[], { merge: false }>();
    if (error) throw new Error(error.message, { cause: error });
    return data;
  });
  return [...tools.sort((a, b) => a.name.localeCompare(b.name)), ...localMatches];
}

const SIMILAR_LIMIT = 4;

/** Entries of the same kind that do a similar job, the closest first. */
export async function getSimilarTools(id: string): Promise<AITool[]> {
  const { data, error } = await supabase
    .rpc('similar_tools', { for_id: id, amount: SIMILAR_LIMIT })
    .select(TOOL_COLUMNS)
    .overrideTypes<AITool[], { merge: false }>();
  if (error) throw new Error(error.message, { cause: error });
  return data;
}

export type KindCounts = Record<Kind, number>;

const NO_COUNTS: KindCounts = { app: 0, mcp: 0, skill: 0, site: 0 };

export async function loadKindCounts(db: Client, query: ToolsQuery): Promise<KindCounts> {
  const { data, error } = await db.rpc('count_tools', { query: toConditions(query) });
  if (error) throw new Error(error.message, { cause: error });
  return { ...NO_COUNTS, ...Object.fromEntries(data.map(({ kind, total }) => [kind, total])) };
}

/** How many entries of each kind match a query. */
export async function getKindCounts(query: ToolsQuery = {}): Promise<KindCounts> {
  if (isSupabaseAvailable) {
    try {
      return await loadKindCounts(supabase, query);
    } catch (error) {
      logger.warn('Supabase error, counting bundled tools:', error);
    }
  }
  const counts = { ...NO_COUNTS };
  for (const { kind } of filterLocalTools(query)) counts[kind] += 1;
  return counts;
}

export interface Facets {
  /** The most used ones first. */
  categories: string[];
  /** One example of every mix of values, so the page only offers filters that match something. */
  examples: Facet[];
}

export async function loadFacets(db: Client, kind: Kind): Promise<Facets> {
  const { data, error } = await db.rpc('tool_facets', { for_kind: kind });
  if (error) throw new Error(error.message, { cause: error });
  return {
    categories: data
      .filter(row => row.category !== null)
      .sort((a, b) => b.total - a.total || a.category!.localeCompare(b.category!))
      .map(row => row.category!),
    examples: data.filter(row => row.category === null),
  };
}

/** What the entries of a kind can be filtered by. */
export async function getFacets(kind: Kind): Promise<Facets> {
  if (isSupabaseAvailable) {
    try {
      return await loadFacets(supabase, kind);
    } catch (error) {
      logger.warn('Supabase error, using bundled filters:', error);
    }
  }
  const examples = localAiTools.filter(tool => tool.kind === kind);
  return { categories: [...new Set(examples.map(tool => tool.category))].sort(), examples };
}

/** Names of the cached answers. The server fills the same ones, see services/prefetch.ts. */
export const toolKeys = {
  list: (query: ToolsQuery) => ['ai-tools', 'list', toConditions(query)],
  new: ['ai-tools', 'new'],
  counts: (query: ToolsQuery) => ['ai-tools', 'counts', toConditions(query)],
  facets: (kind: Kind) => ['ai-tools', 'facets', kind],
};
