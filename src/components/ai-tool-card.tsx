'use client';

import { AITool } from '@/types';
import { AnimatedContainer } from './animated-container';
import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { getFavicon } from '@/lib/favicon';
import Image from 'next/image';

interface AIToolCardProps {
  tool: AITool;
}

export function AIToolCard({ tool }: AIToolCardProps) {
  // Get the favicon URL
  const faviconUrl = tool.favicon || getFavicon(tool.url);

  return (
    <AnimatedContainer className="h-full">
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="h-full w-full"
      >
        <div className="h-full flex flex-col rounded-xl border border-card-border bg-card shadow-sm transition-all hover:shadow-md overflow-hidden">
          <div className="flex flex-col space-y-2 p-4">
            <div className="flex items-center gap-3 mb-1">
              <div className="relative w-8 h-8 rounded-md overflow-hidden bg-accent flex items-center justify-center">
                <Image
                  src={faviconUrl}
                  alt={`${tool.name} logo`}
                  width={32}
                  height={32}
                  className="object-contain"
                  onError={(e) => {
                    // If favicon fails to load, show the first letter of the tool name
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    target.parentElement!.innerHTML = tool.name.charAt(0).toUpperCase();
                    target.parentElement!.className += ' text-lg font-bold text-primary';
                  }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold tracking-tight truncate">{tool.name}</h3>
              </div>
              <span className={`shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                tool.pricing === 'Free/Self-hosted' || tool.pricing === 'Free'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                  : tool.pricing === 'Freemium'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                    : 'bg-accent text-accent-foreground'
              }`}>
                {tool.pricing}
              </span>
            </div>

            <p className="text-xs text-muted-foreground line-clamp-2">{tool.description}</p>

            <div className="flex flex-wrap gap-1 pt-1">
              <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary">
                {tool.category}
              </span>

              {tool.tags && tool.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-accent text-accent-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {tool.features && tool.features.length > 0 && (
            <div className="px-4 pb-2">
              <div className="pt-1 border-t border-card-border">
                <ul className="grid grid-cols-1 gap-1 py-2">
                  {tool.features.slice(0, 2).map((feature) => (
                    <li key={feature} className="flex items-start">
                      <span className="mr-1.5 text-primary text-xs">✓</span>
                      <span className="text-xs text-muted-foreground truncate">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="mt-auto p-4 pt-0">
            <button
              className="inline-flex w-full items-center justify-center rounded-lg font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary-hover h-8 px-3 text-xs shadow-sm"
              onClick={() => window.open(tool.url, '_blank')}
            >
              Visit Website
              <ExternalLink className="ml-1.5 h-3 w-3" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatedContainer>
  );
}
