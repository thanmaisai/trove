'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { AITool } from '@/types';
import { getPaginatedAITools } from '@/backend/services/aiToolsService';

interface UseInfiniteScrollOptions {
  pageSize?: number;
  category?: string;
  searchQuery?: string;
  enabled?: boolean;
}

interface UseInfiniteScrollResult {
  tools: AITool[];
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => void;
}

export function useInfiniteScroll({
  pageSize = 10,
  category,
  searchQuery,
  enabled = true
}: UseInfiniteScrollOptions = {}): UseInfiniteScrollResult {
  const [tools, setTools] = useState<AITool[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const [initialLoad, setInitialLoad] = useState(true);

  // Keep track of the current request to avoid race conditions
  const currentRequestRef = useRef<string | null>(null);

  // Function to load more data
  const loadMore = useCallback(async () => {
    if (!enabled || isLoading || !hasMore) {
      console.log(`Skipping loadMore: enabled=${enabled}, isLoading=${isLoading}, hasMore=${hasMore}`);
      return;
    }

    try {
      setIsLoading(true);

      // Generate a unique request ID
      const requestId = Date.now().toString();
      currentRequestRef.current = requestId;

      console.log(`Fetching page ${page} with pageSize ${pageSize}, category=${category}, searchQuery=${searchQuery}`);

      // Force a small delay to ensure UI updates properly
      await new Promise(resolve => setTimeout(resolve, 100));

      const newTools = await getPaginatedAITools(page, pageSize, category, searchQuery);
      console.log(`Received ${newTools.length} new tools for page ${page}`);

      // Check if this is still the current request
      if (currentRequestRef.current !== requestId) {
        console.log('Request was superseded by a newer request');
        return;
      }

      // If we got fewer items than requested, we've reached the end
      const reachedEnd = newTools.length < pageSize;

      if (newTools.length === 0) {
        console.log('No more tools to load, setting hasMore=false');
        setHasMore(false);
      } else {
        setTools(prevTools => {
          // Filter out duplicates (by ID)
          const existingIds = new Set(prevTools.map(tool => tool.id));
          const uniqueNewTools = newTools.filter(tool => !existingIds.has(tool.id));

          console.log(`Adding ${uniqueNewTools.length} unique new tools to existing ${prevTools.length} tools`);

          // If we didn't get any unique new tools, we've reached the end
          if (uniqueNewTools.length === 0) {
            console.log('No unique new tools, setting hasMore=false');
            setTimeout(() => setHasMore(false), 0);
            return prevTools;
          }

          return [...prevTools, ...uniqueNewTools];
        });

        // Only increment the page if we got some data
        if (newTools.length > 0) {
          setPage(prevPage => {
            console.log(`Incrementing page from ${prevPage} to ${prevPage + 1}`);
            return prevPage + 1;
          });
        }

        // If we've reached the end, set hasMore to false
        if (reachedEnd) {
          console.log('Reached end of data, setting hasMore=false');
          setHasMore(false);
        }
      }

      setError(null);
    } catch (err) {
      console.error('Error fetching tools:', err);
      setError('Failed to load more tools. Please try again later.');
    } finally {
      setIsLoading(false);
      setInitialLoad(false);
    }
  }, [page, pageSize, category, searchQuery, hasMore, enabled, isLoading]);

  // Initial load
  useEffect(() => {
    if (enabled && initialLoad) {
      loadMore();
    }
  }, [loadMore, enabled, initialLoad]);

  // Reset when filters change
  useEffect(() => {
    setTools([]);
    setPage(0);
    setHasMore(true);
    setInitialLoad(true);
    currentRequestRef.current = null;
  }, [category, searchQuery]);

  return { tools, isLoading, error, hasMore, loadMore };
}
