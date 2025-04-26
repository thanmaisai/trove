'use client';

import { AnimatedContainer } from './animated-container';
import { motion } from 'framer-motion';
import { SearchBar } from './search-bar';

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
              className="inline-flex items-center justify-center p-1.5 px-4 mb-6 rounded-full glass text-sm font-medium border border-border"
              whileHover={{ scale: 1.05 }}
            >
              <span className="mr-2 text-secondary">✨</span>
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
              <div className="flex items-center space-x-2 bg-muted px-4 py-2 rounded-full">
                <span className="w-3 h-3 rounded-full bg-green-500"></span>
                <span className="text-sm">100+ Tools</span>
              </div>
              <div className="flex items-center space-x-2 bg-muted px-4 py-2 rounded-full">
                <span className="w-3 h-3 rounded-full bg-primary"></span>
                <span className="text-sm">10+ Categories</span>
              </div>
              <div className="flex items-center space-x-2 bg-muted px-4 py-2 rounded-full">
                <span className="w-3 h-3 rounded-full bg-secondary"></span>
                <span className="text-sm">Updated Weekly</span>
              </div>
            </div>
          </AnimatedContainer>
        </div>
      </div>
      
      {/* Decorative Elements */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent pointer-events-none"></div>
    </div>
  );
}
