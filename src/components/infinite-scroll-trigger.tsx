'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface InfiniteScrollTriggerProps {
  onTrigger: () => void;
  isLoading: boolean;
  hasMore: boolean;
  threshold?: number;
  rootMargin?: string;
}

export function InfiniteScrollTrigger({
  onTrigger,
  isLoading,
  hasMore,
  threshold = 0.1,
  rootMargin = '600px' // Increased to trigger even earlier
}: InfiniteScrollTriggerProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const [wasTriggered, setWasTriggered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Function to handle intersection
  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    const [entry] = entries;
    setIsVisible(entry.isIntersecting);

    if (entry.isIntersecting && !isLoading && hasMore && !wasTriggered) {
      console.log('Trigger element is intersecting, calling onTrigger');
      setWasTriggered(true);
      onTrigger();
    }
  }, [hasMore, isLoading, onTrigger, wasTriggered]);

  // Reset the triggered state when loading completes
  useEffect(() => {
    if (!isLoading) {
      setWasTriggered(false);
    }
  }, [isLoading]);

  // Set up the intersection observer
  useEffect(() => {
    const triggerElement = triggerRef.current;
    if (!triggerElement) return;

    console.log('Setting up IntersectionObserver for infinite scroll');

    // Clean up any existing observer
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    // Create a new observer
    observerRef.current = new IntersectionObserver(handleIntersection, {
      rootMargin,
      threshold
    });

    observerRef.current.observe(triggerElement);

    return () => {
      console.log('Cleaning up IntersectionObserver');
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [handleIntersection, rootMargin, threshold]);

  // Manual trigger if we have more data but it's not loading
  useEffect(() => {
    if (isVisible && hasMore && !isLoading && !wasTriggered) {
      console.log('Visible and has more data, triggering load');
      setWasTriggered(true);
      onTrigger();
    }
  }, [isVisible, hasMore, isLoading, wasTriggered, onTrigger]);

  // Add a button to manually trigger loading more
  const handleManualLoad = () => {
    if (!isLoading && hasMore) {
      console.log('Manual load triggered');
      onTrigger();
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center my-6">
      {/* Hidden trigger element for intersection observer */}
      <div
        ref={triggerRef}
        className="w-full h-4"
        style={{ marginBottom: '20px' }}
      />

      {/* Visible UI elements */}
      {isLoading && (
        <div className="flex flex-col items-center py-4">
          <div className="h-8 w-8 border-4 border-t-primary border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-muted-foreground mt-2">Loading more tools...</p>
        </div>
      )}

      {!isLoading && hasMore && (
        <button
          onClick={handleManualLoad}
          className="px-4 py-2 rounded-lg bg-gradient-primary text-white font-medium shadow-sm hover:shadow-glow transition-all"
        >
          Load More
        </button>
      )}

      {!hasMore && (
        <div className="text-sm text-muted-foreground py-4">
          You've reached the end!
        </div>
      )}
    </div>
  );
}
