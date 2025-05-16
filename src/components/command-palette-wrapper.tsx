'use client';

import { useCommandPalette } from '@/context/command-palette-context';
import { CommandPalette } from './command-palette';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';


export function CommandPaletteWrapper() {
  const { isOpen, closeCommandPalette, openCommandPalette, tools, categories, loadMoreTools } = useCommandPalette();
  const router = useRouter();
  const handleSearch = (query: string) => {
    // Load more tools when searching
    if (query.trim().length > 0) {
      loadMoreTools(query);
    }
  };

  const handleCategorySelect = (category: string) => {
    // Navigate to home page with category filter
    router.push(`/?category=${encodeURIComponent(category)}`);

    // Close the command palette after navigation
    closeCommandPalette();
  };

  return (
    <>
      <CommandPalette
        isOpen={isOpen}
        onClose={closeCommandPalette}
        onSearch={handleSearch}
        onCategorySelect={handleCategorySelect}
        tools={tools}
        categories={categories}
      />

      {/* Minimal Search Button */}
      <button
        onClick={openCommandPalette}
        className="fixed bottom-6 right-6 z-10 p-2 rounded-full bg-primary text-primary shadow-md hover:shadow-lg transition-all flex items-center gap-1"
        aria-label="Search (⌘K)"
      >
        <Search className="h-4 w-4" />
        <kbd className="hidden sm:flex h-4 items-center rounded font-mono text-[10px] font-medium text-primart px-1" suppressHydrationWarning>
          ⌘K
        </kbd>
      </button>
    </>
  );
}
