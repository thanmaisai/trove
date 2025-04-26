'use client';

import { AnimatedContainer } from './animated-container';

export function Header() {
  return (
    <header className="py-10 md:py-16">
      <div className="container mx-auto px-4">
        <AnimatedContainer className="text-center">
          <div className="inline-flex items-center justify-center p-1.5 px-3 mb-4 rounded-full bg-accent text-accent-foreground text-sm font-medium">
            <span className="mr-2 text-primary">✨</span>
            <span>Discover the best AI tools in one place</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-hover">
            AI Tools Handbook
          </h1>
          <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto">
            A curated collection of the best AI tools available on the internet.
            Discover tools for content creation, image generation, productivity, and more.
          </p>
        </AnimatedContainer>
      </div>
    </header>
  );
}
