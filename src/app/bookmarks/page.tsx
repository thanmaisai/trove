'use client';

import { AnimatedContainer } from '@/components/animated-container';
import { Navbar } from '@/components/navbar';
import { motion } from 'framer-motion';
import { Bookmark } from 'lucide-react';
import { BookmarkedLazyLoadingGrid } from '@/components/bookmarked-lazy-loading-grid';

export default function BookmarksPage() {

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Elements */}
      <div className="bg-blur-circle bg-blur-circle-1"></div>
      <div className="bg-blur-circle bg-blur-circle-2"></div>
      <div className="bg-blur-circle bg-blur-circle-3"></div>
      <div className="noise-overlay"></div>

      {/* Navbar */}
      <Navbar />

      {/* Main Content */}
      <main>
        <section className="py-12">
          <div className="container mx-auto px-4">
            <AnimatedContainer>
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <Bookmark className="h-6 w-6 text-primary" />
                  <h1 className="text-3xl font-bold">Your Bookmarks</h1>
                </div>
                <p className="text-muted-foreground">
                  Tools you&apos;ve saved for quick access. Click the star icon to add or remove bookmarks.
                </p>
              </div>

              {/* Use the BookmarkedLazyLoadingGrid component */}
              <BookmarkedLazyLoadingGrid />
            </AnimatedContainer>
          </div>
        </section>
      </main>
    </div>
  );
}
