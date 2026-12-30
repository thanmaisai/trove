import { useQuery } from '@tanstack/react-query';
import type { Report } from '@/types';

export const REPORTS_KEY = ['reports'];

/** Problems that visitors reported and that wait for the admin. */
export function useReports() {
  return useQuery({
    queryKey: REPORTS_KEY,
    queryFn: async (): Promise<Report[]> => {
      const response = await fetch('/api/admin/ai-tools/reports');
      if (!response.ok) throw new Error('Could not load the reports');
      return response.json();
    },
  });
}
