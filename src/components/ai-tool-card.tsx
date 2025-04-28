'use client';

import React, { useMemo, useEffect } from 'react';
import { AITool } from '@/types';
import { motion } from 'framer-motion';
import {
  CheckCircle, Tag, DollarSign, Gem, Zap, Gift,
  Globe, MessageSquare, Image as ImageIcon, Video, FileText, Code, Search as SearchIcon
} from 'lucide-react';
import { extractDomain, getFaviconUrl, getGoogleFaviconUrl, getDuckDuckGoFaviconUrl } from '@/lib/favicon';
import Image from 'next/image';
import { useBookmarks } from '@/context/bookmarks-context';

interface AIToolCardProps {
  tool: AITool;
}

// Category icons mapping using Lucide React components
const getCategoryIcon = (category: string) => {
  switch (category.toLowerCase()) {
    case 'chatbot':
      return <MessageSquare className="h-2.5 w-2.5" />;
    case 'image generation':
      return <ImageIcon className="h-2.5 w-2.5" />;
    case 'video generation':
      return <Video className="h-2.5 w-2.5" />;
    case 'content creation':
      return <FileText className="h-2.5 w-2.5" />;
    case 'productivity':
      return <Zap className="h-2.5 w-2.5" />;
    case 'development':
      return <Code className="h-2.5 w-2.5" />;
    case 'search':
      return <SearchIcon className="h-2.5 w-2.5" />;
    default:
      return <Globe className="h-2.5 w-2.5" />;
  }
};

// Get category color based on category name
const getCategoryColor = (category: string) => {
  switch (category.toLowerCase()) {
    case 'chatbot':
      return 'bg-blue-500';
    case 'image generation':
      return 'bg-purple-500';
    case 'video generation':
      return 'bg-red-500';
    case 'content creation':
      return 'bg-orange-500';
    case 'productivity':
      return 'bg-green-500';
    case 'development':
      return 'bg-cyan-500';
    case 'search':
      return 'bg-amber-500';
    default:
      return 'bg-gray-500';
  }
};

// Helper function to show the first letter when all favicon services fail
function showLetterFallback(imgElement: HTMLImageElement | null, name: string = 'A') {
  try {
    if (!imgElement || !imgElement.parentElement) return;

    // Hide the image
    imgElement.style.display = 'none';

    // Remove any existing letter span (to avoid duplicates)
    const existingSpan = imgElement.parentElement.querySelector('.tool-letter');
    if (existingSpan) return;

    // Create and add the letter span
    const letterSpan = document.createElement('span');

    // Safely get the first letter
    let firstLetter = 'A';
    if (typeof name === 'string' && name.length > 0) {
      firstLetter = name.charAt(0).toUpperCase();
    }

    letterSpan.textContent = firstLetter;
    letterSpan.className = 'text-sm font-bold gradient-text tool-letter';
    imgElement.parentElement.appendChild(letterSpan);
  } catch {
    // Silent fail - worst case the image will just be broken
    // but the app won't crash
  }
}

// Default export for lazy loading compatibility
function AIToolCard({ tool }: AIToolCardProps) {
  // Get bookmarks context
  const { isBookmarked, toggleBookmark } = useBookmarks();

  // Check if this tool is bookmarked
  const bookmarked = isBookmarked(tool.id);

  // Get the favicon URL with fallback - memoized for performance
  const faviconUrl = useMemo(() => {
    // For server-side rendering, use a consistent approach to avoid hydration mismatch
    try {
      if (tool && tool.url) {
        const domain = extractDomain(String(tool.url));
        return domain ? getFaviconUrl(domain) : '/placeholder-icon.svg';
      }
    } catch {
      // Silent fail
    }
    return '/placeholder-icon.svg';
  }, [tool]);

  // State to track if we're using a direct favicon
  const [directFaviconUrl, setDirectFaviconUrl] = React.useState<string | null>(null);

  // Set favicon URL when component mounts
  useEffect(() => {
    // Only run in browser environment
    if (typeof window === 'undefined') return;

    try {
      // Use the tool's favicon if available
      if (tool && tool.favicon) {
        setDirectFaviconUrl(String(tool.favicon));
      }
    } catch {
      // Silent fail
    }
  }, [tool]);

  // Animation variants - memoized to prevent unnecessary re-renders
  const cardVariants = useMemo(() => ({
    initial: { y: 20, opacity: 0 },
    animate: { y: 0, opacity: 1, transition: { duration: 0.3 } },
    hover: { y: -5, transition: { duration: 0.2 } }
  }), []);

  // Get pricing badge details (icon, color, label) - memoized for performance
  const pricingBadgeDetails = useMemo(() => {
    const pricing = tool.pricing.toLowerCase();

    if (pricing.includes('free') && pricing.includes('self-hosted')) {
      return {
        icon: <Zap className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-green-500 text-white',
        label: 'Free/Self-hosted'
      };
    } else if (pricing === 'free') {
      return {
        icon: <Gift className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-green-500 text-white',
        label: 'Free'
      };
    } else if (pricing === 'freemium') {
      return {
        icon: <Gem className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-blue-500 text-white',
        label: 'Freemium'
      };
    } else if (pricing === 'paid') {
      return {
        icon: <DollarSign className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-purple-500 text-white',
        label: 'Paid'
      };
    } else if (pricing.includes('subscription')) {
      return {
        icon: <DollarSign className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-orange-500 text-white',
        label: 'Subscription'
      };
    } else if (pricing.includes('trial')) {
      return {
        icon: <Gem className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-cyan-500 text-white',
        label: 'Free Trial'
      };
    } else if (pricing.includes('open') && pricing.includes('source')) {
      return {
        icon: <Zap className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-teal-500 text-white',
        label: 'Open Source'
      };
    } else if (pricing.includes('enterprise')) {
      return {
        icon: <DollarSign className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-slate-600 text-white',
        label: 'Enterprise'
      };
    } else {
      return {
        icon: <DollarSign className="mr-0.5 h-2.5 w-2.5" />,
        classes: 'bg-gray-500 text-white',
        label: tool.pricing
      };
    }
  }, [tool.pricing]);

  return (
    <motion.div
      className="h-full"
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover="hover"
    >
      <div className="h-full glass-card border border-border/20 rounded-xl overflow-hidden shadow-sm transition-all duration-300 hover:shadow-glow glass-card-hover">
        {/* Top gradient bar */}
        <div className="h-0.5 w-full bg-gradient-primary"></div>

        {/* Card content */}
        <div className="p-3.5">
          {/* Header with logo and pricing */}
          <div className="flex items-center gap-2.5 mb-2">
            {/* Logo/Favicon */}
            <div className="relative w-8 h-8 rounded-md overflow-hidden bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shadow-sm flex-shrink-0">
              <Image
                src={directFaviconUrl || faviconUrl || '/placeholder-icon.svg'}
                alt={`${tool.name} logo`}
                width={32}
                height={32}
                className="object-contain"
                suppressHydrationWarning
                unoptimized={true} // Skip Next.js image optimization for external images
                onError={(e) => {
                  try {
                    const target = e.target as HTMLImageElement;
                    if (!target) return;

                    // Safely get the domain
                    let domain = '';
                    if (tool && typeof tool.url === 'string') {
                      domain = extractDomain(tool.url);
                    }

                    if (!domain) {
                      // If no domain, show the first letter
                      showLetterFallback(target, tool?.name || 'A');
                      return;
                    }

                    // Simple fallback chain:
                    // 1. If Clearbit fails, try Google favicon service
                    if (target.src.includes('clearbit.com')) {
                      target.src = getGoogleFaviconUrl(domain);
                      return;
                    }

                    // 2. If Google fails, try DuckDuckGo
                    if (target.src.includes('google.com')) {
                      target.src = getDuckDuckGoFaviconUrl(domain);
                      return;
                    }

                    // 3. If all services fail, show the first letter
                    showLetterFallback(target, tool?.name || 'A');
                  } catch (error) {
                    // If any error occurs, try to show the first letter
                    try {
                      showLetterFallback(e.target as HTMLImageElement, tool?.name || 'A');
                    } catch {
                      // Ultimate fallback - do nothing
                    }
                  }
                }}
              />
            </div>

            {/* Tool name and pricing */}
            <div className="flex-1 min-w-0 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-tight truncate pr-2 text-foreground" suppressHydrationWarning>{tool.name}</h3>
              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full flex items-center ${pricingBadgeDetails.classes}`}>
                {pricingBadgeDetails.icon}
                <span className="truncate">{pricingBadgeDetails.label}</span>
              </span>
            </div>
          </div>

          {/* Description - shorter and more concise */}
          <p className="text-xs text-muted-foreground line-clamp-2 mb-2.5 leading-relaxed" suppressHydrationWarning>{tool.description}</p>

          {/* Category and Tags - clean, simple UI */}
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {/* Category badge */}
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${getCategoryColor(tool.category)} text-white cursor-default`}>
              {getCategoryIcon(tool.category)}
              <span className="ml-1">{tool.category}</span>
            </span>

            {/* Tags */}
            {tool.tags && tool.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium glass-button text-primary"
              >
                <Tag className="mr-0.5 h-2.5 w-2.5" />
                <span className="truncate max-w-[80px]">{tag}</span>
              </span>
            ))}
          </div>

          {/* Features - clean, simple UI */}
          {tool.features && tool.features.length > 0 && (
            <div className="mb-2.5">
              <ul className="grid grid-cols-1 gap-1">
                {tool.features.slice(0, 2).map((feature) => (
                  <li key={feature} className="flex items-center group">
                    <CheckCircle className="text-primary h-2.5 w-2.5 flex-shrink-0 mr-1" />
                    <span className="text-[10px] text-muted-foreground truncate" suppressHydrationWarning>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Action buttons - clean, simple UI */}
          <div className="flex items-center gap-2 mt-auto pt-3">
            {/* Visit Website Button - Glassmorphic Design */}
            <button
              className="visit-website-btn flex-1"
              onClick={() => window.open(tool.url, '_blank')}
              aria-label="Visit Website"
            >
              <div className="btn-content">
                <span>Visit Website</span>
                <svg className="btn-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M7 17L17 7M17 7H7M17 7V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </button>

            {/* Bookmark Button */}
            <label
              className="ui-bookmark flex items-center justify-center w-8 h-8 rounded-md hover:bg-accent"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                // Toggle bookmark directly on label click
                toggleBookmark(tool.id);
              }}
              title={bookmarked ? "Remove from bookmarks" : "Add to bookmarks"}
            >
              <input
                type="checkbox"
                checked={bookmarked}
                readOnly
              />
              <div className="bookmark">
                <svg viewBox="0 0 32 32">
                  <g>
                    <path d="M27 4v27a1 1 0 0 1-1.625.781L16 24.281l-9.375 7.5A1 1 0 0 1 5 31V4a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4z"></path>
                  </g>
                </svg>
              </div>
            </label>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Named export for direct imports
export { AIToolCard };

// Default export for lazy loading
export default AIToolCard;
