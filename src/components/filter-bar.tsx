'use client';

import { AnimatedContainer } from './animated-container';
import { AITool } from '@/types';

interface FilterBarProps {
  categories: string[];
  onFilterChange: (category: string) => void;
  activeCategory: string;
}

export function FilterBar({ categories, onFilterChange, activeCategory }: FilterBarProps) {
  return (
    <AnimatedContainer
      className="flex flex-wrap gap-2 justify-center mb-8"
      delay={0.2}
    >
      <button
        className={`inline-flex items-center justify-center rounded-md font-medium transition-colors h-8 px-3 text-sm ${
          activeCategory === 'All'
            ? 'bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90'
            : 'border border-gray-300 bg-transparent hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800'
        }`}
        onClick={() => onFilterChange('All')}
      >
        All
      </button>
      {categories.map((category) => (
        <button
          key={category}
          className={`inline-flex items-center justify-center rounded-md font-medium transition-colors h-8 px-3 text-sm ${
            activeCategory === category
              ? 'bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90'
              : 'border border-gray-300 bg-transparent hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800'
          }`}
          onClick={() => onFilterChange(category)}
        >
          {category}
        </button>
      ))}
    </AnimatedContainer>
  );
}

export function getUniqueCategories(tools: AITool[]): string[] {
  const categories = tools.map(tool => tool.category);
  return [...new Set(categories)];
}
