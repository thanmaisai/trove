'use client';

import { AITool } from '@/types';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { aiTools as localAiTools } from '@/data/tools';
import { getUniqueCategories } from '@/components/filter-bar';
import { getAllAITools } from '@/backend/services/aiToolsService';

interface CommandPaletteContextType {
  isOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  tools: AITool[];
  categories: string[];
}

const CommandPaletteContext = createContext<CommandPaletteContextType | undefined>(undefined);

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [tools, setTools] = useState<AITool[]>(localAiTools);
  const [categories, setCategories] = useState<string[]>(getUniqueCategories(localAiTools));
  const pathname = usePathname();

  // Fetch tools from Supabase
  useEffect(() => {
    async function fetchTools() {
      try {
        const data = await getAllAITools();
        setTools(data);
        setCategories(getUniqueCategories(data));
      } catch (err) {
        console.error('Error in command palette context while fetching tools:', err);
        // Fallback to local tools if fetch fails
        setTools(localAiTools);
        setCategories(getUniqueCategories(localAiTools));
      }
    }

    fetchTools();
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

  const openCommandPalette = () => setIsOpen(true);
  const closeCommandPalette = () => setIsOpen(false);

  return (
    <CommandPaletteContext.Provider
      value={{
        isOpen,
        openCommandPalette,
        closeCommandPalette,
        tools,
        categories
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
