'use client';

import { AITool } from '@/types';
import { AnimatedContainer } from './animated-container';
import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';

interface AIToolCardProps {
  tool: AITool;
}

export function AIToolCard({ tool }: AIToolCardProps) {
  return (
    <AnimatedContainer className="h-full">
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="h-full w-full"
      >
      <div className="h-full flex flex-col rounded-lg border border-gray-200 bg-white shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col space-y-1.5 p-6">
          <div className="flex justify-between items-start">
            <h3 className="font-semibold leading-none tracking-tight">{tool.name}</h3>
            <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border border-gray-200 text-gray-900 dark:border-gray-800 dark:text-gray-100">
              {tool.pricing}
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{tool.description}</p>
        </div>

        <div className="p-6 pt-0 flex-grow">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Category</h4>
              <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100">
                {tool.category}
              </span>
            </div>

            {tool.tags && tool.tags.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Tags</h4>
                <div className="flex flex-wrap gap-1">
                  {tool.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border border-gray-200 text-gray-900 dark:border-gray-800 dark:text-gray-100"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {tool.features && tool.features.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Features</h4>
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {tool.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center p-6 pt-0">
          <button
            className="inline-flex w-full items-center justify-center rounded-md font-medium transition-colors bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90 h-10 px-4"
            onClick={() => window.open(tool.url, '_blank')}
          >
            Visit Website
            <ExternalLink className="ml-2 h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.div>
    </AnimatedContainer>
  );
}
