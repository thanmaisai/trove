'use client';

import { AnimatedContainer } from './animated-container';
import { motion } from 'framer-motion';
import { SearchBar } from './search-bar';
import { Sparkles, Database, Layers, RefreshCw } from 'lucide-react';

interface HeroProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function Hero({ searchQuery, onSearchChange }: HeroProps) {
  return (
    <div className="relative pt-24 pb-20 md:pt-32 md:pb-24 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full filter blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-secondary/10 rounded-full filter blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <AnimatedContainer delay={0.1}>
            <motion.div
              className="inline-flex items-center justify-center p-1.5 px-4 mb-6 rounded-full glass-button text-sm font-medium border border-border/30"
              whileHover={{ scale: 1.05, boxShadow: "var(--glow-primary)" }}
            >
              <Sparkles className="mr-2 text-secondary h-4 w-4" />
              <span>Discover the best AI tools in one place</span>
            </motion.div>
          </AnimatedContainer>

          <AnimatedContainer delay={0.2}>
            <h1 className="text-4xl md:text-6xl font-bold mb-6 gradient-text">
              AI Tools Handbook
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              A curated collection of the best AI tools available on the internet.
              Discover tools for content creation, image generation, productivity, and more.
            </p>
          </AnimatedContainer>

          <AnimatedContainer delay={0.3}>
            <div className="max-w-2xl mx-auto">
              <SearchBar
                searchQuery={searchQuery}
                onSearchChange={onSearchChange}
              />
            </div>
          </AnimatedContainer>

          <AnimatedContainer delay={0.4}>
            <div className="flex flex-wrap justify-center gap-3 mt-8">
              <motion.div
                className="flex items-center space-x-2 glass-button px-4 py-2 rounded-full"
                whileHover={{ scale: 1.05 }}
              >
                <Database className="h-4 w-4 text-green-500 animate-pulse-slow" />
                <span className="text-sm font-medium">100+ Tools</span>
              </motion.div>
              <motion.div
                className="flex items-center space-x-2 glass-button px-4 py-2 rounded-full"
                whileHover={{ scale: 1.05 }}
              >
                <Layers className="h-4 w-4 text-primary animate-pulse-slow" />
                <span className="text-sm font-medium">10+ Categories</span>
              </motion.div>
              <motion.div
                className="flex items-center space-x-2 glass-button px-4 py-2 rounded-full"
                whileHover={{ scale: 1.05 }}
              >
                <RefreshCw className="h-4 w-4 text-secondary animate-pulse-slow" />
                <span className="text-sm font-medium">Updated Weekly</span>
              </motion.div>
            </div>
          </AnimatedContainer>
        </div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent pointer-events-none"></div>
    </div>
  );
}
