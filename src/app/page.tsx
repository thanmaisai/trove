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
    <div className="min-h-screen bg-background">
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
            <AnimatedContainer className="text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="text-xl font-medium mb-2">No results found</h3>
                <p className="text-muted-foreground">
                  No AI tools found matching your criteria. Try adjusting your search or filters.
                </p>
              </div>
            </AnimatedContainer>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredTools.map((tool) => (
                <AIToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          )}
        </main>

        <footer className="py-12 mt-12 border-t border-border">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-4 md:mb-0">
              <p className="font-medium text-lg">AI Tools Handbook</p>
              <p className="text-sm text-muted-foreground">A curated collection of the best AI tools</p>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2025 AI Tools Handbook. All rights reserved.
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
