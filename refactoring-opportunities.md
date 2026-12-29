# Refactoring Opportunities for Performance and Maintainability

This document outlines potential areas where refactoring would yield significant performance gains and maintainability improvements without changing functionality.

## 1. Favicon Handling Optimization

**Current Issues:**
- Duplicate favicon handling logic across multiple components (ai-tool-card.tsx, command-palette.tsx)
- Multiple fallback strategies implemented in different ways
- DOM manipulation in error handlers

**Refactoring Opportunities:**
- Create a unified `FaviconComponent` that handles all fallback logic
- Implement a favicon caching mechanism to prevent repeated network requests
- Replace direct DOM manipulation with React state management

**Implementation Approach:**
```tsx
// src/components/favicon.tsx
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { extractDomain, getFaviconUrl, getGoogleFaviconUrl, getDuckDuckGoFaviconUrl } from '@/lib/favicon';

interface FaviconProps {
  url: string;
  name: string;
  size?: number;
  className?: string;
}

export function Favicon({ url, name, size = 32, className = '' }: FaviconProps) {
  const [currentSrc, setCurrentSrc] = useState<string>('');
  const [fallbackIndex, setFallbackIndex] = useState(0);
  const [showLetter, setShowLetter] = useState(false);
  
  useEffect(() => {
    const domain = extractDomain(url);
    if (!domain) {
      setShowLetter(true);
      return;
    }
    
    // Start with primary source
    setCurrentSrc(getFaviconUrl(domain));
  }, [url]);
  
  const handleError = () => {
    const domain = extractDomain(url);
    if (!domain) {
      setShowLetter(true);
      return;
    }
    
    // Try fallbacks in sequence
    if (fallbackIndex === 0) {
      setFallbackIndex(1);
      setCurrentSrc(getGoogleFaviconUrl(domain));
    } else if (fallbackIndex === 1) {
      setFallbackIndex(2);
      setCurrentSrc(getDuckDuckGoFaviconUrl(domain));
    } else {
      setShowLetter(true);
    }
  };
  
  if (showLetter) {
    return (
      <div 
        className={`flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20 ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="text-sm font-bold gradient-text">
          {name.charAt(0).toUpperCase()}
        </span>
      </div>
    );
  }
  
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ width: size, height: size }}>
      <Image
        src={currentSrc}
        alt={`${name} logo`}
        width={size}
        height={size}
        className="object-contain"
        onError={handleError}
        unoptimized={true}
      />
    </div>
  );
}
```

## 2. Redundant API Calls and Data Fetching

**Current Issues:**
- Multiple similar Supabase queries in aiToolsService.ts
- Repeated fallback logic to local data
- Lack of proper caching for API responses

**Refactoring Opportunities:**
- Implement a data fetching layer with proper caching
- Use React Query or SWR for data fetching with built-in caching
- Consolidate similar Supabase queries into reusable functions

**Implementation Approach:**
```tsx
// src/lib/api-client.ts
import { supabase } from '@/lib/supabase';
import { AITool } from '@/types';

// Cache implementation
const cache = new Map<string, { data: any, timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export async function fetchFromSupabase<T>(
  table: string,
  query: (builder: any) => any,
  cacheKey: string,
  fallbackData?: T
): Promise<T> {
  // Check cache first
  const cachedItem = cache.get(cacheKey);
  if (cachedItem && Date.now() - cachedItem.timestamp < CACHE_TTL) {
    return cachedItem.data;
  }
  
  try {
    // Build and execute query
    const builder = supabase.from(table);
    const { data, error } = await query(builder);
    
    if (error) {
      console.error(`Supabase error for ${cacheKey}:`, error.message);
      if (fallbackData) return fallbackData;
      throw error;
    }
    
    if (data && data.length > 0) {
      // Update cache
      cache.set(cacheKey, { data, timestamp: Date.now() });
      return data;
    }
    
    if (fallbackData) return fallbackData;
    return [] as unknown as T;
  } catch (err) {
    console.error(`Error fetching ${cacheKey}:`, err);
    if (fallbackData) return fallbackData;
    throw err;
  }
}

// Clear cache
export function clearCache(keyPattern?: string) {
  if (keyPattern) {
    for (const key of cache.keys()) {
      if (key.includes(keyPattern)) {
        cache.delete(key);
      }
    }
  } else {
    cache.clear();
  }
}
```

## 3. Component Optimization

**Current Issues:**
- Heavy re-renders in AIToolCard component
- Excessive use of useMemo for simple operations
- Duplicate code in command palette for different tabs

**Refactoring Opportunities:**
- Implement React.memo for pure components
- Optimize render performance with proper dependency arrays
- Extract repeated UI patterns into reusable components

**Implementation Approach:**
```tsx
// Memoize the AIToolCard component
import React from 'react';

// Extract pricing badge to a separate component
export const PricingBadge = React.memo(({ pricing }: { pricing: string }) => {
  // Pricing badge logic here
  return (
    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full flex items-center ${badgeClasses}`}>
      {icon}
      <span className="truncate">{label}</span>
    </span>
  );
});

// Memoize the entire card component
export const AIToolCard = React.memo(function AIToolCard({ tool }: AIToolCardProps) {
  // Component implementation
});
```

## 4. Lazy Loading Implementation

**Current Issues:**
- Global loadedCards Map in LazyAIToolCard could lead to memory leaks
- Intersection Observer setup/teardown on each component mount

**Refactoring Opportunities:**
- Use a more efficient approach for tracking loaded cards
- Implement a shared Intersection Observer instance
- Consider using Next.js built-in image optimization more effectively

**Implementation Approach:**
```tsx
// src/hooks/useIntersectionObserver.ts
import { useEffect, useRef, useState } from 'react';

// Shared observer instance
const observers = new Map<string, IntersectionObserver>();

export function useIntersectionObserver(
  options = { rootMargin: '200px', threshold: 0.1 },
  observerId = 'default'
) {
  const elementRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    
    let observer = observers.get(observerId);
    
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          // Get the element's data attribute to identify which element triggered this
          const targetId = entry.target.getAttribute('data-observe-id');
          if (entry.isIntersecting && targetId) {
            // Find the setState function for this specific element
            const callback = callbackMap.get(targetId);
            if (callback) callback(true);
          }
        });
      }, options);
      
      observers.set(observerId, observer);
    }
    
    // Create a unique ID for this instance
    const id = Math.random().toString(36).substring(2, 9);
    element.setAttribute('data-observe-id', id);
    
    // Store the setState function in a map
    const callbackMap = new Map<string, (value: boolean) => void>();
    callbackMap.set(id, setIsVisible);
    
    observer.observe(element);
    
    return () => {
      if (element && observer) {
        observer.unobserve(element);
        callbackMap.delete(id);
      }
    };
  }, [options, observerId]);
  
  return { elementRef, isVisible };
}
```

## 5. Error Handling and Logging

**Current Issues:**
- Inconsistent error handling patterns
- Silent failures in many places
- Excessive console logging in production code

**Refactoring Opportunities:**
- Implement a centralized error handling strategy
- Create a logging service with different log levels
- Add proper error boundaries around critical components

**Implementation Approach:**
```tsx
// src/lib/logger.ts
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3
};

// Set minimum log level based on environment
const MIN_LOG_LEVEL: LogLevel = process.env.NODE_ENV === 'production' ? 'warn' : 'debug';

export const logger = {
  debug: (message: string, ...args: any[]) => {
    if (LOG_LEVELS[MIN_LOG_LEVEL] <= LOG_LEVELS.debug) {
      console.debug(`[DEBUG] ${message}`, ...args);
    }
  },
  
  info: (message: string, ...args: any[]) => {
    if (LOG_LEVELS[MIN_LOG_LEVEL] <= LOG_LEVELS.info) {
      console.info(`[INFO] ${message}`, ...args);
    }
  },
  
  warn: (message: string, ...args: any[]) => {
    if (LOG_LEVELS[MIN_LOG_LEVEL] <= LOG_LEVELS.warn) {
      console.warn(`[WARN] ${message}`, ...args);
    }
  },
  
  error: (message: string, error?: any, ...args: any[]) => {
    if (LOG_LEVELS[MIN_LOG_LEVEL] <= LOG_LEVELS.error) {
      console.error(`[ERROR] ${message}`, error, ...args);
    }
  }
};

// Error boundary component
import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  fallback?: ReactNode;
  children: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('Component error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || <div>Something went wrong.</div>;
    }

    return this.props.children;
  }
}
```

## 6. Code Duplication in Command Palette

**Current Issues:**
- Repeated code for handling tool items in different tabs
- Duplicate favicon error handling logic
- Similar UI patterns repeated multiple times

**Refactoring Opportunities:**
- Extract common UI patterns into reusable components
- Create a unified item renderer for different types of items
- Consolidate event handlers

**Implementation Approach:**
```tsx
// Extract a reusable CommandPaletteItem component
function CommandPaletteItem({ 
  icon, 
  label, 
  isSelected, 
  onClick, 
  onMouseEnter 
}: CommandPaletteItemProps) {
  return (
    <button
      className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
        isSelected ? 'bg-accent/50' : ''
      }`}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
    >
      <div className="h-5 w-5 flex-shrink-0 flex items-center justify-center">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-xs truncate">{label}</div>
      </div>
    </button>
  );
}
```

## Implementation Priority

1. **Favicon Component** - High impact, relatively easy to implement
2. **Data Fetching Layer** - High impact on performance, medium complexity
3. **Error Handling** - Medium impact, low complexity
4. **Component Optimization** - Medium impact, medium complexity
5. **Lazy Loading** - Medium impact, higher complexity
6. **Command Palette Refactoring** - Lower impact, medium complexity

These refactoring opportunities would significantly improve the performance and maintainability of the codebase without changing any functionality.
