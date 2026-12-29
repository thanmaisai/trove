'use client';

import { useEffect, useRef } from 'react';

interface InfiniteScrollTriggerProps {
  onTrigger: () => void;
  isLoading: boolean;
  hasMore: boolean;
  /** Stops automatic loading after an error, so only the button retries. */
  failed?: boolean;
}

export function InfiniteScrollTrigger({ onTrigger, isLoading, hasMore, failed = false }: InfiniteScrollTriggerProps) {
  const triggerRef = useRef<HTMLDivElement>(null);

  // A new observer reports at once, so a page that does not fill the screen loads the next one
  useEffect(() => {
    const element = triggerRef.current;
    if (!element || !hasMore || isLoading || failed) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onTrigger();
      },
      // scrollMargin does the same as rootMargin for the main panel, which scrolls on wide screens
      { rootMargin: '600px', scrollMargin: '600px' } as IntersectionObserverInit
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [onTrigger, hasMore, isLoading, failed]);

  if (!hasMore) return null;

  return (
    <div ref={triggerRef} className="flex justify-center py-8">
      <button
        type="button"
        onClick={onTrigger}
        disabled={isLoading}
        className="btn btn-tonal state"
      >
        {isLoading ? 'Loading…' : failed ? 'Could not load more. Try again' : 'Load more'}
      </button>
    </div>
  );
}
