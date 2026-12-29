'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FilterBar } from '@/components/filter-bar';
import { LazyLoadingGrid } from '@/components/lazy-loading-grid';
import { Navbar } from '@/components/navbar';
import { ShimmerCardGrid } from '@/components/shimmer-card-grid';
import { useCategories } from '@/hooks/use-ai-tools';

function ToolBrowser() {
  const router = useRouter();
  const { data: categories = [] } = useCategories();
  // The URL holds the filter, so links, search and the back button all agree
  const activeCategory = useSearchParams().get('category') || 'All';

  const selectCategory = (category: string) => {
    router.push(category === 'All' ? '/' : `/?category=${encodeURIComponent(category)}`, { scroll: false });
  };

  return (
    <>
      <FilterBar categories={categories} activeCategory={activeCategory} onFilterChange={selectCategory} />
      <div className="mt-8">
        <LazyLoadingGrid key={activeCategory} category={activeCategory} />
      </div>
    </>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Elements */}
      <div className="bg-blur-circle bg-blur-circle-1"></div>
      <div className="bg-blur-circle bg-blur-circle-2"></div>
      <div className="bg-blur-circle bg-blur-circle-3"></div>
      <div className="noise-overlay"></div>

      <Navbar />

      <main>
        <section id="categories" className="py-12">
          <div className="container mx-auto px-4">
            <Suspense fallback={<ShimmerCardGrid count={15} />}>
              <ToolBrowser />
            </Suspense>
          </div>
        </section>
      </main>
    </div>
  );
}
