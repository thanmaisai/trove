import { useQuery } from '@tanstack/react-query';
import { getAllAITools, getAIToolsByCategory, searchAITools } from '@/services/aiToolsService';

// Query keys for consistent caching
export const aiToolsKeys = {
  all: ['ai-tools'] as const,
  lists: () => [...aiToolsKeys.all, 'list'] as const,
  list: (filters: Record<string, unknown>) => [...aiToolsKeys.lists(), { filters }] as const,
  details: () => [...aiToolsKeys.all, 'detail'] as const,
  detail: (id: string) => [...aiToolsKeys.details(), id] as const,
  search: (query: string) => [...aiToolsKeys.all, 'search', query] as const,
  category: (category: string) => [...aiToolsKeys.all, 'category', category] as const,
};

// Hook to fetch all AI tools with caching
export function useAITools() {
  const query = useQuery({
    queryKey: aiToolsKeys.lists(),
    queryFn: async () => {
      console.log('🔄 React Query: Fetching AI tools from API...');
      const data = await getAllAITools();
      console.log('✅ React Query: Successfully fetched', data.length, 'AI tools');
      return data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes - tools don't change frequently
    gcTime: 60 * 60 * 1000, // 1 hour
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // Log cache status
  if (query.isSuccess && query.isFetched && !query.isFetching) {
    console.log('📦 React Query: Using cached data for AI tools');
  }

  if (query.isError) {
    console.error('❌ React Query: Error fetching AI tools:', query.error);
  }

  return query;
}

// Hook to fetch AI tools by category with caching
export function useAIToolsByCategory(category: string) {
  return useQuery({
    queryKey: aiToolsKeys.category(category),
    queryFn: () => getAIToolsByCategory(category),
    enabled: !!category, // Only run if category is provided
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

// Hook to search AI tools with caching
export function useSearchAITools(query: string) {
  return useQuery({
    queryKey: aiToolsKeys.search(query),
    queryFn: () => searchAITools(query),
    enabled: !!query && query.length >= 2, // Only search if query is at least 2 characters
    staleTime: 5 * 60 * 1000, // 5 minutes - search results can be more dynamic
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

// Hook to prefetch all AI tools (useful for preloading)
export function usePrefetchAITools() {
  const queryClient = useQuery({
    queryKey: aiToolsKeys.lists(),
    queryFn: getAllAITools,
    staleTime: 10 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });

  return queryClient;
}
