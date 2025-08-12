'use client';

import { ReactNode, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { persister } from '@/lib/query-client';

interface QueryProviderProps {
  children: ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  // Create a new QueryClient instance for each provider
  // This ensures proper hydration in Next.js
  const [queryClient] = useState(
    () => new QueryClient({
      defaultOptions: {
        queries: {
          // Cache data for 5 minutes before considering it stale
          staleTime: 5 * 60 * 1000, // 5 minutes
          // Keep data in cache for 30 minutes after last use
          gcTime: 30 * 60 * 1000, // 30 minutes
          // Retry failed requests 3 times
          retry: 3,
          // Don't refetch on window focus by default
          refetchOnWindowFocus: false,
          // Don't refetch on reconnect by default
          refetchOnReconnect: false,
          // Don't refetch on mount if data is fresh
          refetchOnMount: false,
        },
      },
    })
  );

  // If persister is available (client-side), use PersistQueryClientProvider
  // Otherwise, use regular QueryClientProvider (server-side)
  if (persister) {
    return (
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister,
          // Persist cache for 24 hours
          maxAge: 24 * 60 * 60 * 1000, // 24 hours
        }}
      >
        {children}
      </PersistQueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
