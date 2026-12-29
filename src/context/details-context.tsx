'use client';

import { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { AITool } from '@/types';

interface DetailsContextType {
  tool: AITool | null;
  openDetails: (tool: AITool) => void;
  closeDetails: () => void;
}

const DetailsContext = createContext<DetailsContextType | undefined>(undefined);

/** Holds the tool whose details are open. */
export function DetailsProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<{ tool: AITool; pathname: string } | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const openDetails = useCallback((tool: AITool) => {
    opener.current = document.activeElement as HTMLElement | null;
    setOpen({ tool, pathname });
  }, [pathname]);

  const closeDetails = useCallback(() => {
    setOpen(null);
    opener.current?.focus({ preventScroll: true });
  }, []);

  // Details belong to the page they were opened on
  const tool = open?.pathname === pathname ? open.tool : null;

  return <DetailsContext.Provider value={{ tool, openDetails, closeDetails }}>{children}</DetailsContext.Provider>;
}

export function useDetails(): DetailsContextType {
  const context = useContext(DetailsContext);
  if (!context) throw new Error('useDetails must be used within a DetailsProvider');
  return context;
}
