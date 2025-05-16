'use client';

import { useState, useEffect, useRef } from 'react';
import { AITool } from '@/types';
import { getPaginatedAITools } from '@/backend/services/aiToolsService';
import { LazyAIToolCard } from './lazy-ai-tool-card';
import { ShimmerCardGrid } from './shimmer-card-grid';
import { motion } from 'framer-motion';
import { useBookmarks } from '@/context/bookmarks-context';
import Link from 'next/link';

export function BookmarkedLazyLoadingGrid() {
  const { bookmarkedTools } = useBookmarks();
  const [tools, setTools] = useState<AITool[]>([]);
  const [filteredTools, setFilteredTools] = useState<AITool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const pageSize = 10; // Larger page size for bookmarks since there are usually fewer

  // Function to load data
  const loadData = async (currentPage: number, isInitialLoad = false) => {
    try {
      if (isInitialLoad) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      console.log(`Loading page ${currentPage} for bookmarks`);
      const newTools = await getPaginatedAITools(currentPage, pageSize);
      console.log(`Received ${newTools.length} tools for page ${currentPage}`);

      if (newTools.length === 0) {
        setHasMore(false);
      } else {
        setTools(prevTools => {
          // Filter out duplicates by ID
          const existingIds = new Set(prevTools.map(tool => tool.id));
          const uniqueNewTools = newTools.filter(tool => !existingIds.has(tool.id));
          
          if (uniqueNewTools.length === 0) {
            setHasMore(false);
            return prevTools;
          }
          
          return [...prevTools, ...uniqueNewTools];
        });
        
        setPage(prevPage => prevPage + 1);
      }
    } catch (err) {
      console.error('Error loading tools:', err);
      setError('Failed to load tools. Please try again.');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  // Initial data load
  useEffect(() => {
    loadData(0, true);
  }, []);

  // Filter tools to only show bookmarked ones
  useEffect(() => {
    const bookmarked = tools.filter(tool => bookmarkedTools.includes(tool.id));
    setFilteredTools(bookmarked);
  }, [tools, bookmarkedTools]);

  // Set up intersection observer for infinite scrolling
  useEffect(() => {
    // Only observe if we have bookmarked tools and there might be more to load
    if (filteredTools.length === 0 || !hasMore) return;

    const observer = new IntersectionObserver(
      entries => {
        const [entry] = entries;
        if (entry.isIntersecting && !isLoading && !isLoadingMore && hasMore) {
          console.log('Load more element is visible, loading more data');
          loadData(page);
        }
      },
      { rootMargin: '200px' }
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [page, isLoading, isLoadingMore, hasMore, filteredTools.length]);

  // Handle manual load more
  const handleLoadMore = () => {
    if (!isLoading && !isLoadingMore && hasMore) {
      loadData(page);
    }
  };

  if (isLoading && filteredTools.length === 0) {
    return <ShimmerCardGrid count={pageSize} />;
  }

  if (error && filteredTools.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-xl font-bold mb-2 text-red-500">{error}</div>
        <button
          onClick={() => loadData(0, true)}
          className="px-4 py-2 bg-primary text-white rounded-md"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (filteredTools.length === 0) {
    return (
      <div className="text-center py-16">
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
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {filteredTools.map(tool => (
          <LazyAIToolCard key={tool.id} tool={tool} />
        ))}
      </div>

      {/* Load more trigger */}
      <div ref={loadMoreRef} className="w-full py-8 flex justify-center">
        {isLoadingMore ? (
          <div className="flex flex-col items-center">
            <div className="h-8 w-8 border-4 border-t-primary border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
            <p className="text-sm text-muted-foreground mt-2">Loading more tools...</p>
          </div>
        ) : hasMore ? (
          <motion.button
            onClick={handleLoadMore}
            className="px-4 py-2 rounded-lg bg-gradient-primary text-white font-medium shadow-sm hover:shadow-glow transition-all"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Load More
          </motion.button>
        ) : (
          <p className="text-sm text-muted-foreground">You've reached the end!</p>
        )}
      </div>
    </div>
  );
}
