import { useQuery } from '@tanstack/react-query';
import type { Suggestion } from '@/types';

export const SUGGESTIONS_KEY = ['suggestions'];

/** Entries that the weekly job found and that wait for the admin. */
export function useSuggestions() {
  return useQuery({
    queryKey: SUGGESTIONS_KEY,
    queryFn: async (): Promise<Suggestion[]> => {
      const response = await fetch('/api/admin/ai-tools/suggestions');
      if (!response.ok) throw new Error('Could not load the suggestions');
      return response.json();
    },
  });
}
