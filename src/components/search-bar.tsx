'use client';

import { Search, X } from 'lucide-react';
import { motion } from 'framer-motion';

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function SearchBar({ searchQuery, onSearchChange }: SearchBarProps) {
  return (
    <div className="relative w-full">
      <motion.div
        className="relative group"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Glow effect */}
        <div className="absolute inset-0 bg-gradient-primary rounded-2xl blur opacity-20 group-hover:opacity-30 transition duration-300"></div>

        {/* Glass card */}
        <div className="relative glass-card border border-border/20 shadow-lg rounded-2xl overflow-hidden backdrop-blur-xl">
          <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary">
            <Search className="h-5 w-5" />
          </div>

          <input
            type="text"
            placeholder="Search AI tools by name, category, or feature..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-12 pr-12 py-4 bg-transparent rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary text-foreground placeholder:text-muted-foreground"
          />

          {searchQuery && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => onSearchChange('')}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 p-1 rounded-full glass-button hover:shadow-glow transition-all"
            >
              <span className="sr-only">Clear search</span>
              <X className="h-4 w-4" />
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* Search suggestions - can be expanded later */}
      {searchQuery && searchQuery.length > 2 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-full left-0 right-0 mt-2 glass-card border border-border/20 rounded-xl shadow-lg z-10 p-2"
        >
          <div className="text-xs text-muted-foreground p-2">
            Try searching for a category like <button onClick={() => onSearchChange('Chatbot')} className="text-primary hover:underline">Chatbot</button>, <button onClick={() => onSearchChange('Image Generation')} className="text-primary hover:underline">Image Generation</button>, or <button onClick={() => onSearchChange('Productivity')} className="text-primary hover:underline">Productivity</button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
