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
      className="flex flex-wrap gap-2 justify-center mb-12"
      delay={0.2}
    >
      <div className="bg-accent p-1.5 rounded-xl flex flex-wrap gap-1 justify-center shadow-sm">
        <button
          className={`inline-flex items-center justify-center rounded-lg font-medium transition-duration-200 py-2 px-4 text-sm ${
            activeCategory === 'All'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-transparent text-foreground hover:bg-card-hover'
          }`}
          onClick={() => onFilterChange('All')}
        >
          All
        </button>
        {categories.map((category) => (
          <button
            key={category}
            className={`inline-flex items-center justify-center rounded-lg font-medium transition-duration-200 py-2 px-4 text-sm ${
              activeCategory === category
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-transparent text-foreground hover:bg-card-hover'
            }`}
            onClick={() => onFilterChange(category)}
          >
            {category}
          </button>
        ))}
      </div>
    </AnimatedContainer>
  );
}

export function getUniqueCategories(tools: AITool[]): string[] {
  const categories = tools.map(tool => tool.category);
  return [...new Set(categories)];
}
