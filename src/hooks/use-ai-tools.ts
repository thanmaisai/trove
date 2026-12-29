import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getFacets, getFavoriteKinds, getKindCounts, getToolsByIds, getToolsPage, type ToolsQuery } from '@/services/aiToolsService';
import type { Kind } from '@/types';

const TEN_MINUTES = 10 * 60 * 1000;

/** Entries that match a query, loaded page by page. */
export function useInfiniteTools(query: ToolsQuery) {
  return useInfiniteQuery({
    queryKey: ['ai-tools', 'list', query],
    queryFn: ({ pageParam }) => getToolsPage(pageParam, query),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, lastPageParam) => (lastPage.hasMore ? lastPageParam + 1 : undefined),
    staleTime: TEN_MINUTES,
  });
}

/** How many entries of each kind match a search. Undefined until loaded. */
export function useKindCounts(search = ''): Record<Kind, number> | undefined {
  return useQuery({
    queryKey: ['ai-tools', 'counts', search],
    queryFn: () => getKindCounts(search),
    staleTime: TEN_MINUTES,
  }).data;
}

/** The values that entries of a kind can be filtered by. */
export function useFacets(kind?: Kind) {
  return useQuery({
    queryKey: ['ai-tools', 'facets', kind],
    queryFn: () => getFacets(kind!),
    enabled: kind !== undefined,
    staleTime: TEN_MINUTES,
  });
}

export function useFavoriteKinds(): Kind[] {
  const { data = [] } = useQuery({
    queryKey: ['ai-tools', 'favorite-kinds'],
    queryFn: getFavoriteKinds,
    staleTime: TEN_MINUTES,
  });
  return data;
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
    queryFn: () => getToolsPage(0, { kind, search: query }, limit),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
    staleTime: TEN_MINUTES,
  });
}
