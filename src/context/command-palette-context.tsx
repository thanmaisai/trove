'use client';

import { AITool } from '@/types';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { aiTools as localAiTools } from '@/data/tools';
import { getUniqueCategories } from '@/components/filter-bar';
import { getAllCategories, getPaginatedAITools } from '@/backend/services/aiToolsService';

interface CommandPaletteContextType {
  isOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  tools: AITool[];
  categories: string[];
  loadMoreTools: (searchQuery?: string) => Promise<void>;
}

const CommandPaletteContext = createContext<CommandPaletteContextType | undefined>(undefined);

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [tools, setTools] = useState<AITool[]>(localAiTools);
  const [categories, setCategories] = useState<string[]>(getUniqueCategories(localAiTools));
  const pathname = usePathname();

  // Fetch categories and initial set of tools
  useEffect(() => {
    async function fetchCategoriesAndTools() {
      try {
        // Fetch categories separately
        const categoryList = await getAllCategories();
        setCategories(['All', ...categoryList]);

        // Fetch just the first page of tools for the command palette
        // This is more efficient than fetching all tools
        const initialTools = await getPaginatedAITools(0, 20); // Fetch first 20 tools
        setTools(initialTools);
      } catch (err) {
        console.error('Error in command palette context while fetching data:', err);
        // Fallback to local tools if fetch fails
        setTools(localAiTools);
        setCategories(['All', ...getUniqueCategories(localAiTools)]);
      }
    }

    fetchCategoriesAndTools();
  }, []);

  // Handle keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close command palette when route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Function to load more tools when needed (e.g., when searching)
  const loadMoreTools = async (searchQuery?: string) => {
    try {
      // If we already have a good number of tools, don't fetch more
      if (tools.length >= 50 && !searchQuery) return;

      // Fetch more tools with the search query if provided
      const page = Math.floor(tools.length / 20); // Calculate next page
      const moreTools = await getPaginatedAITools(page, 20, undefined, searchQuery);

      // Merge with existing tools, avoiding duplicates
      const existingIds = new Set(tools.map(tool => tool.id));
      const uniqueNewTools = moreTools.filter(tool => !existingIds.has(tool.id));

      if (uniqueNewTools.length > 0) {
        setTools(prev => [...prev, ...uniqueNewTools]);
      }
    } catch (err) {
      console.error('Error loading more tools:', err);
    }
  };

  const openCommandPalette = () => {
    // Load more tools when opening the command palette
    loadMoreTools();
    setIsOpen(true);
  };

  const closeCommandPalette = () => setIsOpen(false);

  return (
    <CommandPaletteContext.Provider
      value={{
        isOpen,
        openCommandPalette,
        closeCommandPalette,
        tools,
        categories,
        loadMoreTools
      }}
    >
      {children}
    </CommandPaletteContext.Provider>
  );
}

export function useCommandPalette() {
  const context = useContext(CommandPaletteContext);
  if (context === undefined) {
    throw new Error('useCommandPalette must be used within a CommandPaletteProvider');
  }
  return context;
}
