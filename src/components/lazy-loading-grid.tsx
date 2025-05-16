'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { AITool } from '@/types';
import { getPaginatedAITools } from '@/backend/services/aiToolsService';
import { LazyAIToolCard } from './lazy-ai-tool-card';
import { ShimmerCardGrid } from './shimmer-card-grid';
import { motion } from 'framer-motion';

interface LazyLoadingGridProps {
  category?: string;
  searchQuery?: string;
}

export function LazyLoadingGrid({ category, searchQuery }: LazyLoadingGridProps) {
  const [tools, setTools] = useState<AITool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const pageSize = 6; // Small page size for smoother loading

  // Function to load data - wrapped in useCallback to avoid recreation on each render
  const loadData = useCallback(async (currentPage: number, isInitialLoad = false) => {
    try {
      if (isInitialLoad) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      console.log(`[LazyLoadingGrid] Loading page ${currentPage} with category=${category}, searchQuery=${searchQuery}`);

      // Add a small delay to ensure UI updates properly
      await new Promise(resolve => setTimeout(resolve, 100));

      const newTools = await getPaginatedAITools(
        currentPage,
        pageSize,
        category !== 'All' ? category : undefined,
        searchQuery
      );
      console.log(`[LazyLoadingGrid] Received ${newTools.length} tools for page ${currentPage}`);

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
  }, [category, searchQuery, pageSize]);

  // Initial data load
  useEffect(() => {
    // Reset state when filters change
    setTools([]);
    setPage(0);
    setHasMore(true);
    setError(null);

    // Load first page
    loadData(0, true);
  }, [category, searchQuery, loadData]);

  // Set up intersection observer for infinite scrolling
  useEffect(() => {
    console.log(`[LazyLoadingGrid] Setting up intersection observer, page=${page}, isLoading=${isLoading}, isLoadingMore=${isLoadingMore}, hasMore=${hasMore}`);

    const observer = new IntersectionObserver(
      entries => {
        const [entry] = entries;
        if (entry.isIntersecting && !isLoading && !isLoadingMore && hasMore) {
          console.log('[LazyLoadingGrid] Load more element is visible, loading more data');
          loadData(page);
        }
      },
      { rootMargin: '400px', threshold: 0.1 }
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      console.log('[LazyLoadingGrid] Observing load more element');
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        console.log('[LazyLoadingGrid] Cleaning up observer');
        observer.unobserve(currentRef);
      }
    };
  }, [page, isLoading, isLoadingMore, hasMore, loadData]);

  // Handle manual load more
  const handleLoadMore = () => {
    if (!isLoading && !isLoadingMore && hasMore) {
      loadData(page);
    }
  };

  if (isLoading && tools.length === 0) {
    return <ShimmerCardGrid count={pageSize} />;
  }

  if (error && tools.length === 0) {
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

  if (tools.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-xl font-bold mb-2">No tools found</div>
        <div className="text-gray-500">
          Try adjusting your search or filter criteria.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {tools.map(tool => (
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
