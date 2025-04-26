'use client';

import { AITool } from '@/types';
import { motion } from 'framer-motion';
import { ExternalLink, Star, CheckCircle, Tag, Layers } from 'lucide-react';
import { getFavicon } from '@/lib/favicon';
import Image from 'next/image';
import { useState } from 'react';

interface AIToolCardProps {
  tool: AITool;
}

export function AIToolCard({ tool }: AIToolCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  // Get the favicon URL
  const faviconUrl = tool.favicon || getFavicon(tool.url);

  // Animation variants
  const cardVariants = {
    initial: { y: 20, opacity: 0 },
    animate: { y: 0, opacity: 1, transition: { duration: 0.3 } },
    hover: { y: -5, transition: { duration: 0.2 } }
  };

  // Determine pricing badge color
  const getPricingBadgeClasses = () => {
    if (tool.pricing === 'Free/Self-hosted' || tool.pricing === 'Free') {
      return 'bg-gradient-to-r from-green-500 to-emerald-600 text-white';
    } else if (tool.pricing === 'Freemium') {
      return 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white';
    } else {
      return 'bg-gradient-to-r from-secondary to-secondary-hover text-white';
    }
  };

  return (
    <motion.div
      className="h-full"
      variants={cardVariants}
      initial="initial"
      animate="animate"
      whileHover="hover"
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
    >
      <div className="h-full glass-card border border-border/20 rounded-xl overflow-hidden shadow-md transition-all duration-300 hover:shadow-glow glass-card-hover">
        <div className="relative">
          {/* Top gradient bar */}
          <div className="h-1.5 w-full bg-gradient-primary"></div>

          {/* Card content */}
          <div className="p-5">
            <div className="flex items-start gap-3 mb-3">
              {/* Logo/Favicon */}
              <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shadow-sm">
                <Image
                  src={faviconUrl}
                  alt={`${tool.name} logo`}
                  width={40}
                  height={40}
                  className="object-contain"
                  onError={(e) => {
                    // If favicon fails to load, show the first letter of the tool name
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    target.parentElement!.innerHTML = tool.name.charAt(0).toUpperCase();
                    target.parentElement!.className += ' text-lg font-bold gradient-text';
                  }}
                />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold tracking-tight truncate">{tool.name}</h3>
                <div className="flex items-center mt-1">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${getPricingBadgeClasses()}`}>
                    {tool.pricing}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{tool.description}</p>

            {/* Tags */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-primary/10 text-primary">
                <Layers className="mr-1 h-3 w-3" />
                {tool.category}
              </span>

              {tool.tags && tool.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-accent text-accent-foreground"
                >
                  <Tag className="mr-1 h-3 w-3" />
                  {tag}
                </span>
              ))}
            </div>

            {/* Features */}
            {tool.features && tool.features.length > 0 && (
              <div className="mb-4">
                <ul className="grid grid-cols-1 gap-1.5">
                  {tool.features.slice(0, 2).map((feature) => (
                    <li key={feature} className="flex items-start">
                      <CheckCircle className="mr-1.5 text-primary h-3.5 w-3.5 flex-shrink-0" />
                      <span className="text-xs text-muted-foreground truncate">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2">
              <motion.button
                className="flex-1 inline-flex items-center justify-center rounded-lg font-medium py-2 px-3 text-xs bg-gradient-primary text-white shadow-sm hover:shadow-glow transition-all"
                onClick={() => window.open(tool.url, '_blank')}
                whileTap={{ scale: 0.97 }}
              >
                Visit Website
                <ExternalLink className="ml-1.5 h-3 w-3" />
              </motion.button>

              <motion.button
                className="p-2 rounded-lg glass-button hover:shadow-glow transition-all"
                whileTap={{ scale: 0.9 }}
              >
                <Star className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
