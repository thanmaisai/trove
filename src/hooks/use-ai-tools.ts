import { useCallback } from 'react';
import { infiniteQueryOptions, keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { ALL_KINDS } from '@/lib/kinds';
import type { Cursor } from '@/lib/paging';
import {
  getFacets,
  getKindCounts,
  getNewTools,
  getSimilarTools,
  getToolsByIds,
  getToolsPage,
  type KindCounts,
  toolKeys,
  type ToolsQuery,
  UUID,
} from '@/services/ai-tools';
import type { AITool, Kind } from '@/types';

const TEN_MINUTES = 10 * 60 * 1000;

const listOptions = (query: ToolsQuery) =>
  infiniteQueryOptions({
    queryKey: toolKeys.list(query),
    queryFn: ({ pageParam, signal }) => getToolsPage(pageParam, query, undefined, signal),
    initialPageParam: null as Cursor | null,
    getNextPageParam: lastPage => lastPage.next,
    staleTime: TEN_MINUTES,
  });

/** Entries that match a query, loaded page by page. The last list stays until the next one is there. */
export function useInfiniteTools(query: ToolsQuery) {
  return useInfiniteQuery({ ...listOptions(query), placeholderData: keepPreviousData });
}

/** Loads a list ahead, for example when the pointer reaches the filter that shows it. */
export function usePrefetchTools() {
  const queryClient = useQueryClient();
  return useCallback((query: ToolsQuery) => void queryClient.prefetchInfiniteQuery(listOptions(query)), [queryClient]);
}

/** The newest entries of every kind, for the home page. */
export function useNewTools() {
  return useQuery({
    queryKey: toolKeys.new,
    queryFn: ({ signal }) => getNewTools(signal),
    staleTime: TEN_MINUTES,
  });
}

/** How many entries of each kind match a query. Undefined until loaded. */
export function useKindCounts(query: ToolsQuery = {}): KindCounts | undefined {
  return useQuery({
    queryKey: toolKeys.counts(query),
    queryFn: () => getKindCounts(query),
    staleTime: TEN_MINUTES,
  }).data;
}

/** What the entries of a kind can be filtered by. */
export function useFacets(kind: Kind) {
  return useQuery({
    queryKey: toolKeys.facets(kind),
    queryFn: () => getFacets(kind),
    staleTime: TEN_MINUTES,
  });
}

/** The kinds that the developer's favorites include. */
export function useFavoriteKinds(): Kind[] {
  const counts = useKindCounts({ favorites: true });
  return counts ? ALL_KINDS.filter(kind => counts[kind] > 0) : [];
}

/** Entries that could replace this one. Websites and the bundled list have none. */
export function useSimilarTools({ id, kind }: AITool) {
  return useQuery({
    queryKey: ['ai-tools', 'similar', id],
    queryFn: () => getSimilarTools(id),
    enabled: kind !== 'site' && UUID.test(id),
    staleTime: TEN_MINUTES,
  });
}

export function useToolsByIds(ids: string[]) {
  const sortedIds = ids.toSorted();
  return useQuery({
    queryKey: ['ai-tools', 'by-ids', sortedIds],
    queryFn: () => getToolsByIds(sortedIds),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
    staleTime: TEN_MINUTES,
  });
}

export function useToolSearch(search: string, limit: number, kind?: Kind) {
  const query = search.trim();
  return useQuery({
    queryKey: ['ai-tools', 'search', query, limit, kind],
    queryFn: ({ signal }) => getToolsPage(null, { kind, search: query }, limit, signal),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
    staleTime: TEN_MINUTES,
  });
}
