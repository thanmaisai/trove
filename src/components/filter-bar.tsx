'use client';

import { motion } from 'framer-motion';
import { AITool } from '@/types';

interface FilterBarProps {
  categories: string[];
  onFilterChange: (category: string) => void;
  activeCategory: string;
}

// Category icons mapping
const categoryIcons: Record<string, string> = {
  'All': '🌐',
  'Chatbot': '💬',
  'Image Generation': '🎨',
  'Video Generation': '🎬',
  'Content Creation': '📝',
  'Productivity': '⚡',
  'Development': '💻',
  'Search': '🔍',
  // Add more icons for other categories
};

export function FilterBar({ categories, onFilterChange, activeCategory }: FilterBarProps) {
  // Animation variants for staggered children
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="mb-12 mt-4">
      <motion.div
        className="text-center mb-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h2 className="text-2xl font-bold mb-2">Browse by Category</h2>
        <p className="text-muted-foreground">Filter AI tools by their primary function</p>
      </motion.div>

      <motion.div
        className="flex flex-wrap gap-3 justify-center"
        variants={container}
        initial="hidden"
        animate="show"
      >
        <motion.button
          variants={item}
          className={`glass border border-border/40 rounded-xl px-4 py-3 flex items-center space-x-2 transition-all ${
            activeCategory === 'All'
              ? 'bg-gradient-primary text-white shadow-glow border-primary/50'
              : 'hover:shadow-md hover:-translate-y-1'
          }`}
          onClick={() => onFilterChange('All')}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          <span className="text-lg">{categoryIcons['All'] || '🌐'}</span>
          <span className="font-medium">All Tools</span>
        </motion.button>

        {categories.map((category) => (
          <motion.button
            key={category}
            variants={item}
            className={`glass border border-border/40 rounded-xl px-4 py-3 flex items-center space-x-2 transition-all ${
              activeCategory === category
                ? 'bg-gradient-primary text-white shadow-glow border-primary/50'
                : 'hover:shadow-md hover:-translate-y-1'
            }`}
            onClick={() => onFilterChange(category)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            <span className="text-lg">{categoryIcons[category] || '🔧'}</span>
            <span className="font-medium">{category}</span>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}

export function getUniqueCategories(tools: AITool[]): string[] {
  const categories = tools.map(tool => tool.category);
  return [...new Set(categories)];
}
