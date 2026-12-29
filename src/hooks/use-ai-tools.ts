import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getAllCategories, getToolsByIds, getToolsPage } from '@/services/aiToolsService';

const TEN_MINUTES = 10 * 60 * 1000;

/** Tools that match a category and a search, loaded page by page. */
export function useInfiniteTools(category: string, search = '') {
  return useInfiniteQuery({
    queryKey: ['ai-tools', 'list', category, search],
    queryFn: ({ pageParam }) => getToolsPage(pageParam, { category, search }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, lastPageParam) => (lastPage.hasMore ? lastPageParam + 1 : undefined),
    staleTime: TEN_MINUTES,
  });
}

/** How many tools the directory holds. Undefined until loaded. */
export function useToolTotal(): number | undefined {
  // Same query as the unfiltered home page, so the two share one request
  return useInfiniteTools('All').data?.pages[0].total;
}

export function useCategories() {
  return useQuery({
    queryKey: ['ai-tools', 'categories'],
    queryFn: getAllCategories,
    staleTime: TEN_MINUTES,
  });
}

export function useToolsByIds(ids: string[]) {
  const sortedIds = [...ids].sort();
  return useQuery({
    queryKey: ['ai-tools', 'by-ids', sortedIds],
    queryFn: () => getToolsByIds(sortedIds),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
    staleTime: TEN_MINUTES,
  });
}

export function useToolSearch(search: string, limit: number) {
  const query = search.trim();
  return useQuery({
    queryKey: ['ai-tools', 'search', query, limit],
    queryFn: () => getToolsPage(0, { search: query }, limit),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
    staleTime: TEN_MINUTES,
  });
}
