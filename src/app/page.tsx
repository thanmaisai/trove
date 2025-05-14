'use client';

import { AnimatedContainer } from '@/components/animated-container';
import { FilterBar, getUniqueCategories } from '@/components/filter-bar';
import { Navbar } from '@/components/navbar';
import { useState, useMemo, useEffect, Suspense } from 'react';
import { motion } from 'framer-motion';
import { SearchParamsProvider, useSearchParamsContext } from '@/components/search-params-provider';
import { getAllAITools } from '@/backend/services/aiToolsService';
import { AITool } from '@/types';
import { ShimmerCardGrid } from '@/components/shimmer-card-grid';
import { LazyAIToolCard } from '@/components/lazy-ai-tool-card';

// Component that uses search params
function HomeContent() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const searchParams = useSearchParamsContext();
  const [tools, setTools] = useState<AITool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch tools from Supabase
  useEffect(() => {
    async function fetchTools() {
      console.log('Starting to fetch AI tools...');
      try {
        setIsLoading(true);
        const data = await getAllAITools();
        console.log(`Successfully fetched ${data.length} AI tools`);
        setTools(data);
        setError(null);
      } catch (err) {
        console.error('Error in page component while fetching tools:', err);
        setError('Failed to load AI tools. Please try again later.');
      } finally {
        setIsLoading(false);
        console.log('Finished loading state');
      }
    }

    fetchTools();
  }, []);

  // Get categories from tools
  const categories = useMemo(() => getUniqueCategories(tools), [tools]);

  // Check URL parameters for category filter
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      const decodedCategory = decodeURIComponent(categoryParam);
      if (categories.includes(decodedCategory)) {
        setActiveCategory(decodedCategory);
      }
    }
  }, [searchParams, categories]);

  const filteredTools = useMemo(() => {
    return tools.filter((tool: AITool) => {
      const matchesSearch =
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.tags.some((tag: string) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = activeCategory === 'All' || tool.category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [tools, searchQuery, activeCategory]);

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
              categories={categories}
              activeCategory={activeCategory}
              onFilterChange={setActiveCategory}
            />

            {/* Loading State with Shimmer UI */}
            {isLoading ? (
              <div className="mt-8">
                <div className="mb-6">
                  <div className="h-8 w-48 bg-foreground/10 rounded shimmer mb-2"></div>
                  <div className="h-4 w-32 bg-foreground/10 rounded shimmer"></div>
                </div>
                <ShimmerCardGrid count={15} />
              </div>
            ) : error ? (
              /* Error State */
              <AnimatedContainer className="text-center py-16">
                <div className="max-w-md mx-auto glass-card border border-border/20 rounded-xl p-8 shadow-md backdrop-blur-xl">
                  <div className="text-5xl mb-4 animate-float">⚠️</div>
                  <h3 className="text-xl font-bold mb-2 gradient-text">Error Loading Tools</h3>
                  <p className="text-muted-foreground">{error}</p>
                  <motion.button
                    onClick={() => window.location.reload()}
                    className="mt-4 px-4 py-2 rounded-lg bg-gradient-primary text-white font-medium shadow-sm hover:shadow-glow transition-all"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Try Again
                  </motion.button>
                </div>
              </AnimatedContainer>
            ) : filteredTools.length === 0 ? (
              /* No Results State */
              <AnimatedContainer className="text-center py-16">
                <div className="max-w-md mx-auto glass-card border border-border/20 rounded-xl p-8 shadow-md backdrop-blur-xl">
                  <div className="text-5xl mb-4 animate-float">🔍</div>
                  <h3 className="text-xl font-bold mb-2 gradient-text">No results found</h3>
                  <p className="text-muted-foreground">
                    No AI tools found matching your criteria. Try adjusting your search or filters.
                  </p>
                  <motion.button
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('All');
                    }}
                    className="mt-4 px-4 py-2 rounded-lg bg-gradient-primary text-white font-medium shadow-sm hover:shadow-glow transition-all"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Reset Filters
                  </motion.button>
                </div>
              </AnimatedContainer>
            ) : (
              /* Results State */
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
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      ({filteredTools.length} tools)
                    </span>
                  </h2>
                  {searchQuery && (
                    <p className="text-muted-foreground">
                      Search results for: <span className="text-primary font-medium">&quot;{searchQuery}&quot;</span>
                    </p>
                  )}
                </motion.div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {filteredTools.map((tool: AITool) => (
                    <LazyAIToolCard key={tool.id} tool={tool} />
                  ))}
                </div>
              </div>
            )}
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
