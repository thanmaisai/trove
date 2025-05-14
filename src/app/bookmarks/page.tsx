'use client';

import { AnimatedContainer } from '@/components/animated-container';
import { Navbar } from '@/components/navbar';
import { useBookmarks } from '@/context/bookmarks-context';
import { motion } from 'framer-motion';
import { Bookmark } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { getAllAITools } from '@/backend/services/aiToolsService';
import { AITool } from '@/types';
import { ShimmerCardGrid } from '@/components/shimmer-card-grid';
import { LazyAIToolCard } from '@/components/lazy-ai-tool-card';

export default function BookmarksPage() {
  // Get bookmarked tools
  const { bookmarkedTools } = useBookmarks();
  const [tools, setTools] = useState<AITool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all tools from Supabase
  useEffect(() => {
    async function fetchTools() {
      console.log('Bookmarks page: Starting to fetch AI tools...');
      try {
        setIsLoading(true);
        const data = await getAllAITools();
        console.log(`Bookmarks page: Successfully fetched ${data.length} AI tools`);
        setTools(data);
        setError(null);
      } catch (err) {
        console.error('Bookmarks page: Error while fetching tools:', err);
        setError('Failed to load AI tools. Please try again later.');
      } finally {
        setIsLoading(false);
        console.log('Bookmarks page: Finished loading state');
      }
    }

    fetchTools();
  }, []);

  // Filter tools to only show bookmarked ones
  const bookmarkedAITools = tools.filter((tool: AITool) => bookmarkedTools.includes(tool.id));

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
        <section className="py-12">
          <div className="container mx-auto px-4">
            <AnimatedContainer>
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <Bookmark className="h-6 w-6 text-primary" />
                  <h1 className="text-3xl font-bold">Your Bookmarks</h1>
                </div>
                <p className="text-muted-foreground">
                  Tools you&apos;ve saved for quick access. Click the star icon to add or remove bookmarks.
                </p>
              </div>

              {/* Loading State with Shimmer UI */}
              {isLoading ? (
                <div>
                  <div className="mb-6">
                    <div className="h-8 w-48 bg-foreground/10 rounded shimmer mb-2"></div>
                    <div className="h-4 w-64 bg-foreground/10 rounded shimmer"></div>
                  </div>
                  <ShimmerCardGrid count={10} />
                </div>
              ) : error ? (
                /* Error State */
                <AnimatedContainer className="text-center py-16">
                  <div className="max-w-md mx-auto glass-card border border-border/20 rounded-xl p-8 shadow-md backdrop-blur-xl">
                    <div className="text-5xl mb-4 animate-float">⚠️</div>
                    <h3 className="text-xl font-bold mb-2 gradient-text">Error Loading Bookmarks</h3>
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
              ) : bookmarkedAITools.length === 0 ? (
                /* No Bookmarks State */
                <AnimatedContainer className="text-center py-16">
                  <div className="max-w-md mx-auto glass-card border border-border/20 rounded-xl p-8 shadow-md backdrop-blur-xl">
                    <div className="text-5xl mb-4 animate-float">🔖</div>
                    <h3 className="text-xl font-bold mb-2 gradient-text">No bookmarks yet</h3>
                    <p className="text-muted-foreground mb-6">
                      You haven&apos;t bookmarked any AI tools yet. Click the star icon on any tool card to add it to your bookmarks.
                    </p>
                    <Link href="/">
                      <motion.button
                        className="px-4 py-2 rounded-lg bg-gradient-primary text-white font-medium shadow-sm hover:shadow-glow transition-all"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        Browse AI Tools
                      </motion.button>
                    </Link>
                  </div>
                </AnimatedContainer>
              ) : (
                /* Results State */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {bookmarkedAITools.map((tool: AITool) => (
                    <LazyAIToolCard key={tool.id} tool={tool} />
                  ))}
                </div>
              )}
            </AnimatedContainer>
          </div>
        </section>
      </main>
    </div>
  );
}
