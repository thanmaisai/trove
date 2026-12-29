'use client';

import { AnimatePresence } from 'framer-motion';
import { Search } from 'lucide-react';
import { useCommandPalette } from '@/context/command-palette-context';
import { CommandPalette } from './command-palette';

export function CommandPaletteWrapper() {
  const { isOpen, closeCommandPalette, openCommandPalette } = useCommandPalette();

  return (
    <>
      {/* Mounted only while open, so each opening starts fresh */}
      <AnimatePresence>{isOpen && <CommandPalette onClose={closeCommandPalette} />}</AnimatePresence>

      <button
        onClick={openCommandPalette}
        className="fixed bottom-6 right-6 z-10 p-2 rounded-full bg-primary text-white shadow-md hover:shadow-lg transition-all flex items-center gap-1"
        aria-label="Search (⌘K)"
      >
        <Search className="h-4 w-4" />
        <kbd className="hidden sm:flex h-4 items-center rounded font-mono text-[10px] font-medium px-1">⌘K</kbd>
      </button>
    </>
  );
}
