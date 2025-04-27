'use client';

import { motion } from 'framer-motion';
import { AITool } from '@/types';
import {
  Globe,
  MessageSquare,
  Image as ImageIcon,
  Video,
  FileText,
  Zap,
  Code,
  Search as SearchIcon,
  Settings
} from 'lucide-react';

interface FilterBarProps {
  categories: string[];
  onFilterChange: (category: string) => void;
  activeCategory: string;
}

// Category icons mapping using Lucide React components
const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'All':
      return <Globe size={14} strokeWidth={2} />;
    case 'Chatbot':
      return <MessageSquare size={14} strokeWidth={2} />;
    case 'Image Generation':
      return <ImageIcon size={14} strokeWidth={2} />;
    case 'Video Generation':
      return <Video size={14} strokeWidth={2} />;
    case 'Content Creation':
      return <FileText size={14} strokeWidth={2} />;
    case 'Productivity':
      return <Zap size={14} strokeWidth={2} />;
    case 'Development':
      return <Code size={14} strokeWidth={2} />;
    case 'Search':
      return <SearchIcon size={14} strokeWidth={2} />;
    default:
      return <Settings size={14} strokeWidth={2} />;
  }
};

export function FilterBar({ categories, onFilterChange, activeCategory }: FilterBarProps) {
  return (
    <div className="mb-8 mt-4">
      <motion.div
        className="text-center mb-4"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h2 className="text-xl font-medium mb-1">Categories</h2>
      </motion.div>

      {/* Scrollable container for categories */}
      <div className="relative">
        {/* Fade effect on edges */}
        <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none"></div>
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none"></div>

        {/* Scrollable categories */}
        <div className="overflow-x-auto pb-2 hide-scrollbar">
          <motion.div
            className="flex space-x-2 px-4 min-w-max mx-auto justify-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, staggerChildren: 0.05 }}
          >
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="px-3 py-1.5 rounded-full flex items-center space-x-1.5 transition-all"
              style={{
                backgroundColor: activeCategory === 'All' ? 'var(--primary)' : 'var(--accent)',
                color: activeCategory === 'All' ? 'white' : 'var(--foreground)',
                fontWeight: activeCategory === 'All' ? '600' : '400',
                boxShadow: activeCategory === 'All' ? 'var(--shadow-sm)' : 'none'
              }}
              onClick={() => onFilterChange('All')}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              suppressHydrationWarning
            >
              {getCategoryIcon('All')}
              <span className="text-xs font-medium">All</span>
            </motion.button>

            {categories.map((category) => {

              // Get the appropriate background color for the active state
              let activeColor = '#6b7280'; // Default gray
              switch (category) {
                case 'Chatbot':
                  activeColor = '#3b82f6'; // blue-500
                  break;
                case 'Image Generation':
                  activeColor = '#8b5cf6'; // purple-500
                  break;
                case 'Video Generation':
                  activeColor = '#ef4444'; // red-500
                  break;
                case 'Content Creation':
                  activeColor = '#f97316'; // orange-500
                  break;
                case 'Productivity':
                  activeColor = '#22c55e'; // green-500
                  break;
                case 'Development':
                  activeColor = '#06b6d4'; // cyan-500
                  break;
                case 'Search':
                  activeColor = '#f59e0b'; // amber-500
                  break;
              }

              return (
                <motion.button
                  key={category}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="px-3 py-1.5 rounded-full flex items-center space-x-1.5 transition-all"
                  style={{
                    backgroundColor: activeCategory === category ? activeColor : 'var(--accent)',
                    color: activeCategory === category ? 'white' : 'var(--foreground)',
                    fontWeight: activeCategory === category ? '600' : '400',
                    boxShadow: activeCategory === category ? 'var(--shadow-sm)' : 'none'
                  }}
                  onClick={() => onFilterChange(category)}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  suppressHydrationWarning
                >
                  {getCategoryIcon(category)}
                  <span className="text-xs font-medium">{category}</span>
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export function getUniqueCategories(tools: AITool[]): string[] {
  const categories = tools.map(tool => tool.category);
  return [...new Set(categories)];
}
