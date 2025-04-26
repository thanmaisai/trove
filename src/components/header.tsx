'use client';

import { AnimatedContainer } from './animated-container';

export function Header() {
  return (
    <header className="py-6 md:py-10">
      <div className="container mx-auto px-4">
        <AnimatedContainer className="text-center">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-2">
            AI Tools Handbook
          </h1>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            A curated collection of the best AI tools available on the internet.
            Discover tools for content creation, image generation, productivity, and more.
          </p>
        </AnimatedContainer>
      </div>
    </header>
  );
}
