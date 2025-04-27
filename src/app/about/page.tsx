'use client';

import { AboutHero } from '@/components/about-hero';
import { Navbar } from '@/components/navbar';
import { AnimatedContainer } from '@/components/animated-container';
import { motion } from 'framer-motion';

export default function About() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Elements */}
      <div className="bg-blur-circle bg-blur-circle-1"></div>
      <div className="bg-blur-circle bg-blur-circle-2"></div>
      <div className="bg-blur-circle bg-blur-circle-3"></div>
      <div className="noise-overlay"></div>

      {/* Navbar */}
      <Navbar />

      {/* Hero Section without search bar */}
      <AboutHero />

      {/* About Content */}
      <main>
        <section className="py-16">
          <div className="container mx-auto px-4">
            <AnimatedContainer>
              <motion.div
                className="max-w-3xl mx-auto glass-card border border-border/20 rounded-xl p-8 shadow-md backdrop-blur-xl"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <h2 className="text-3xl font-bold mb-6 gradient-text">About AI Tools Handbook</h2>
                <div className="space-y-4 text-muted-foreground">
                  <p>
                    Welcome to AI Tools Handbook, your comprehensive guide to the best artificial intelligence tools available on the internet.
                  </p>
                  <p>
                    Our mission is to help you discover and utilize the most powerful AI tools for various purposes, from content creation and image generation to productivity enhancement and development assistance.
                  </p>
                  <p>
                    We carefully curate and categorize each tool, providing you with essential information about its features, pricing, and use cases. Whether you&apos;re a professional looking to streamline your workflow, a creator seeking new ways to express yourself, or simply curious about the capabilities of modern AI, our handbook has something for you.
                  </p>
                  <p>
                    The AI landscape is constantly evolving, and we&apos;re committed to keeping our collection up-to-date with the latest and most innovative tools. We regularly review and add new entries to ensure you have access to cutting-edge AI technology.
                  </p>
                </div>
              </motion.div>
            </AnimatedContainer>
          </div>
        </section>
      </main>
    </div>
  );
}
