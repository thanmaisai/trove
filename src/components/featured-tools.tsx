'use client';

import { AITool } from '@/types';
import { motion } from 'framer-motion';
import { AIToolCard } from './ai-tool-card';

interface FeaturedToolsProps {
  tools: AITool[];
}

export function FeaturedTools({ tools }: FeaturedToolsProps) {
  // Get 3 featured tools (you can implement your own logic to determine featured tools)
  const featuredTools = tools.slice(0, 3);
  
  return (
    <section className="py-16 relative" id="popular">
      {/* Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-64 h-64 bg-primary/5 rounded-full filter blur-3xl"></div>
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-secondary/5 rounded-full filter blur-3xl"></div>
      </div>
      
      <div className="container mx-auto px-4 relative z-10">
        <motion.div 
          className="text-center mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl font-bold mb-4 gradient-text inline-block">Popular AI Tools</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            Discover the most popular AI tools that are revolutionizing how we work and create
          </p>
        </motion.div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredTools.map((tool, index) => (
            <motion.div
              key={tool.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
            >
              <div className="relative">
                {/* Featured badge */}
                <div className="absolute -top-3 -right-3 z-10">
                  <div className="bg-gradient-secondary text-white text-xs font-bold px-3 py-1 rounded-full shadow-glow-secondary">
                    Featured
                  </div>
                </div>
                <AIToolCard tool={tool} />
              </div>
            </motion.div>
          ))}
        </div>
        
        <motion.div 
          className="text-center mt-12"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          viewport={{ once: true }}
        >
          <button className="px-6 py-3 rounded-xl bg-gradient-primary text-white font-medium shadow-glow hover:opacity-90 transition-all">
            Explore All Tools
          </button>
        </motion.div>
      </div>
    </section>
  );
}
