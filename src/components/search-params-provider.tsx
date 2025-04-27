'use client';

import { useSearchParams } from 'next/navigation';
import { createContext, useContext, ReactNode } from 'react';

// Create a context to store search params
const SearchParamsContext = createContext<URLSearchParams | null>(null);

// Provider component that wraps useSearchParams
export function SearchParamsProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  
  return (
    <SearchParamsContext.Provider value={searchParams}>
      {children}
    </SearchParamsContext.Provider>
  );
}

// Hook to use search params safely
export function useSearchParamsContext() {
  const context = useContext(SearchParamsContext);
  if (context === null) {
    throw new Error('useSearchParamsContext must be used within a SearchParamsProvider');
  }
  return context;
}
