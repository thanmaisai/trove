'use client';

import { AIToolCard } from '@/components/ai-tool-card';
import { AnimatedContainer } from '@/components/animated-container';
import { FilterBar, getUniqueCategories } from '@/components/filter-bar';
import { Header } from '@/components/header';
import { SearchBar } from '@/components/search-bar';
import { aiTools } from '@/data/tools';
import { useState, useMemo } from 'react';

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = useMemo(() => getUniqueCategories(aiTools), []);

  const filteredTools = useMemo(() => {
    return aiTools.filter(tool => {
      const matchesSearch =
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = activeCategory === 'All' || tool.category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, activeCategory]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <Header />

        <main className="py-8">
          <SearchBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />

          <FilterBar
            categories={categories}
            activeCategory={activeCategory}
            onFilterChange={setActiveCategory}
          />

          {filteredTools.length === 0 ? (
            <AnimatedContainer className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">
                No AI tools found matching your criteria.
              </p>
            </AnimatedContainer>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTools.map((tool) => (
                <AIToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          )}
        </main>

        <footer className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>© 2025 AI Tools Handbook. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
