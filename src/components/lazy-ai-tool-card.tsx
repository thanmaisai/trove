'use client';

import { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { AITool } from '@/types';

// Simple lazy loading of the AIToolCard component
const AIToolCard = lazy(() => import('./ai-tool-card'));

interface LazyAIToolCardProps {
  tool: AITool;
}

// Placeholder component for when the card is loading
function CardPlaceholder() {
  return (
    <div className="h-full glass-card border border-border/20 rounded-xl overflow-hidden shadow-sm transition-all duration-300 relative shimmer-card">
      <div className="h-0.5 w-full bg-gradient-primary"></div>
      <div className="p-3.5">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-md bg-foreground/10"></div>
            <div className="flex-1 flex justify-between">
              <div className="h-4 w-24 bg-foreground/10 rounded shimmer-light"></div>
              <div className="h-4 w-16 bg-foreground/10 rounded-full"></div>
            </div>
          </div>
          <div className="h-3 w-full bg-foreground/10 rounded shimmer-light mb-1.5"></div>
          <div className="h-3 w-4/5 bg-foreground/10 rounded mb-2.5"></div>
          <div className="flex gap-1.5 mb-2.5">
            <div className="h-5 w-20 bg-foreground/10 rounded-full"></div>
            <div className="h-5 w-16 bg-foreground/10 rounded-full"></div>
          </div>
          <div className="flex gap-2 pt-3">
            <div className="h-8 flex-1 bg-foreground/10 rounded-lg shimmer-light"></div>
            <div className="h-8 w-8 bg-foreground/10 rounded-lg"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Cache to store loaded cards
const loadedCards = new Set<string>();

export function LazyAIToolCard({ tool }: LazyAIToolCardProps) {
  // A card that was shown before appears at once
  const [isVisible, setIsVisible] = useState(() => loadedCards.has(tool.id));
  const cardRef = useRef<HTMLDivElement>(null);

  // Set up intersection observer to detect when card is in viewport
  useEffect(() => {
    if (!cardRef.current || isVisible) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsVisible(true);
          // Mark this card as loaded in our cache
          loadedCards.add(tool.id);
          // Disconnect after becoming visible
          observer.disconnect();
        }
      },
      {
        rootMargin: '200px', // Load cards before they come into view
        threshold: 0.1
      }
    );

    observer.observe(cardRef.current);

    return () => {
      observer.disconnect();
    };
  }, [tool.id, isVisible]);

  return (
    <div ref={cardRef} className="h-full">
      {isVisible ? (
        <Suspense fallback={<CardPlaceholder />}>
          <AIToolCard tool={tool} />
        </Suspense>
      ) : (
        <CardPlaceholder />
      )}
    </div>
  );
}
