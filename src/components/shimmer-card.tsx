'use client';

export function ShimmerCard() {
  return (
    <div className="h-full">
      <div className="h-full glass-card border border-border/20 rounded-xl overflow-hidden shadow-sm transition-all duration-300 relative shimmer-card">
        {/* Top gradient bar */}
        <div className="h-0.5 w-full bg-gradient-primary"></div>

        {/* Card content */}
        <div className="p-3.5">
          {/* Header with logo and pricing */}
          <div className="flex items-center gap-2.5 mb-2">
            {/* Logo/Favicon placeholder */}
            <div className="relative w-8 h-8 rounded-md overflow-hidden bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shadow-sm flex-shrink-0"></div>

            {/* Tool name and pricing */}
            <div className="flex-1 min-w-0 flex items-center justify-between">
              <div className="h-4 w-24 bg-foreground/10 rounded shimmer-light"></div>
              <div className="h-4 w-16 bg-foreground/10 rounded-full"></div>
            </div>
          </div>

          {/* Description placeholder */}
          <div className="mb-2.5">
            <div className="h-3 w-full bg-foreground/10 rounded shimmer-light mb-1.5"></div>
            <div className="h-3 w-4/5 bg-foreground/10 rounded"></div>
          </div>

          {/* Category and Tags - clean, simple UI */}
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {/* Category badge */}
            <div className="h-5 w-20 bg-foreground/10 rounded-full"></div>

            {/* Tags */}
            <div className="h-5 w-16 bg-foreground/10 rounded-full"></div>
            <div className="h-5 w-16 bg-foreground/10 rounded-full"></div>
          </div>

          {/* Action buttons - clean, simple UI */}
          <div className="flex items-center gap-2 mt-auto pt-3">
            {/* Visit Website Button placeholder */}
            <div className="h-8 w-full bg-foreground/10 rounded-lg shimmer-light"></div>

            {/* Bookmark Button placeholder */}
            <div className="h-8 w-8 bg-foreground/10 rounded-lg"></div>
          </div>
        </div>
      </div>
    </div>
  );
}