'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import React from 'react';
import { extractDomain, getFaviconUrl, getGoogleFaviconUrl, getDuckDuckGoFaviconUrl } from '@/backend/lib/favicon';

// Simple in-memory cache for favicon URLs
const faviconCache = new Map<string, string>();

interface FaviconProps {
  url: string;
  name: string;
  size?: number;
  className?: string;
  alt?: string;
}

/**
 * A unified Favicon component that handles all fallback logic
 * and caches favicon URLs to prevent repeated network requests
 */
export function Favicon({ url, name, size = 32, className = '', alt }: FaviconProps) {
  const [currentSrc, setCurrentSrc] = useState<string>('');
  const [fallbackIndex, setFallbackIndex] = useState(0);
  const [showLetter, setShowLetter] = useState(false);

  // Extract domain and set initial favicon source
  useEffect(() => {
    try {
      const domain = extractDomain(url);
      if (!domain) {
        setShowLetter(true);
        return;
      }

      // Check cache first
      if (faviconCache.has(domain)) {
        setCurrentSrc(faviconCache.get(domain) || '');
        return;
      }

      // Start with primary source
      const faviconUrl = getFaviconUrl(domain);
      setCurrentSrc(faviconUrl);

      // Store in cache
      faviconCache.set(domain, faviconUrl);
    } catch (error) {
      console.error('Error setting favicon source:', error);
      setShowLetter(true);
    }
  }, [url]);

  // Handle favicon load errors by trying fallbacks
  const handleError = () => {
    try {
      const domain = extractDomain(url);
      if (!domain) {
        setShowLetter(true);
        return;
      }

      // Try fallbacks in sequence
      if (fallbackIndex === 0) {
        // Try Google favicon service
        setFallbackIndex(1);
        const googleFaviconUrl = getGoogleFaviconUrl(domain);
        setCurrentSrc(googleFaviconUrl);
        faviconCache.set(domain, googleFaviconUrl);
      } else if (fallbackIndex === 1) {
        // Try DuckDuckGo favicon service
        setFallbackIndex(2);
        const duckDuckGoFaviconUrl = getDuckDuckGoFaviconUrl(domain);
        setCurrentSrc(duckDuckGoFaviconUrl);
        faviconCache.set(domain, duckDuckGoFaviconUrl);
      } else {
        // All fallbacks failed, show letter
        setShowLetter(true);
      }
    } catch (error) {
      console.error('Error in favicon fallback:', error);
      setShowLetter(true);
    }
  };

  // If all fallbacks failed, show the first letter of the name
  if (showLetter) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20 rounded-md ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="text-sm font-bold gradient-text">
          {name && name.length > 0 ? name.charAt(0).toUpperCase() : 'A'}
        </span>
      </div>
    );
  }

  // Render the favicon image with fallback handling
  return (
    <div className={`relative overflow-hidden rounded-md ${className}`} style={{ width: size, height: size }}>
      <Image
        src={currentSrc || '/placeholder-icon.svg'}
        alt={alt || `${name} logo`}
        width={size}
        height={size}
        className="object-contain"
        onError={handleError}
        unoptimized={true}
        suppressHydrationWarning
      />
    </div>
  );
}

// Memoized version for performance optimization
export const MemoizedFavicon = React.memo(Favicon);
