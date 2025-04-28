'use client';

import { ShimmerCard } from './shimmer-card';

interface ShimmerCardGridProps {
  count?: number;
}

export function ShimmerCardGrid({ count = 10 }: ShimmerCardGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, index) => (
        <ShimmerCard key={index} />
      ))}
    </div>
  );
}
