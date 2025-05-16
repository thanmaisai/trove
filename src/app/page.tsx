'use client';

import { AnimatedContainer } from '@/components/animated-container';
import { FilterBar, getUniqueCategories } from '@/components/filter-bar';
import { Navbar } from '@/components/navbar';
import { useState, useEffect, Suspense } from 'react';
import { motion } from 'framer-motion';
import { SearchParamsProvider, useSearchParamsContext } from '@/components/search-params-provider';
import { getAllCategories } from '@/backend/services/aiToolsService';
import { LazyLoadingGrid } from '@/components/lazy-loading-grid';

// Component that uses search params
function HomeContent() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const searchParams = useSearchParamsContext();
  const [allCategories, setAllCategories] = useState<string[]>(['All']);

  // Fetch all categories on initial load
  useEffect(() => {
    async function fetchCategories() {
      try {
        // Use the dedicated function to get categories without fetching all tools
        const categories = await getAllCategories();
        setAllCategories(['All', ...categories]);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    }

    fetchCategories();
  }, []);

  // Check URL parameters for category filter
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      const decodedCategory = decodeURIComponent(categoryParam);
      if (allCategories.includes(decodedCategory)) {
        setActiveCategory(decodedCategory);
      }
    }
  }, [searchParams, allCategories]);

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Elements */}
      <div className="bg-blur-circle bg-blur-circle-1"></div>
      <div className="bg-blur-circle bg-blur-circle-2"></div>
      <div className="bg-blur-circle bg-blur-circle-3"></div>
      <div className="noise-overlay"></div>

      {/* Navbar */}
      <Navbar />

      {/* Main Content */}
      <main>
        {/* Categories Section */}
        <section id="categories" className="py-12">
          <div className="container mx-auto px-4">
            <FilterBar
              categories={allCategories}
              activeCategory={activeCategory}
              onFilterChange={setActiveCategory}
            />

            <div className="mt-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="mb-6"
              >
                <h2 className="text-2xl font-bold mb-2">
                  {activeCategory === 'All'
                    ? 'All AI Tools'
                    : `${activeCategory} Tools`}
                </h2>
                {searchQuery && (
                  <p className="text-muted-foreground">
                    Search results for: <span className="text-primary font-medium">&quot;{searchQuery}&quot;</span>
                  </p>
                )}
              </motion.div>

              {/* Lazy Loading Grid Component */}
              <LazyLoadingGrid
                category={activeCategory}
                searchQuery={searchQuery}
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

// Main Home component with Suspense boundary
export default function Home() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SearchParamsProvider>
        <HomeContent />
      </SearchParamsProvider>
    </Suspense>
  );
}
