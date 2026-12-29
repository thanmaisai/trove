'use client';

import { useInfiniteTools } from '@/hooks/use-ai-tools';
import { LazyAIToolCard } from './lazy-ai-tool-card';
import { ShimmerCardGrid } from './shimmer-card-grid';
import { InfiniteScrollTrigger } from './infinite-scroll-trigger';

const GRID = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4';

/** Every tool in a category. Loads the next page as the user scrolls down. */
export function LazyLoadingGrid({ category }: { category: string }) {
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useInfiniteTools(category);

  const title = category === 'All' ? 'All AI Tools' : `${category} Tools`;

  if (isPending) return <ShimmerCardGrid count={15} />;

  if (isError && !data) {
    return (
      <div className="text-center py-16">
        <h2 className="text-xl font-bold mb-2">Could not load the tools</h2>
        <button
          onClick={() => refetch()}
          className="mt-2 px-4 py-2 rounded-lg bg-gradient-primary text-white font-medium"
        >
          Try again
        </button>
      </div>
    );
  }

  const tools = data.pages.flatMap(page => page.tools);
  const total = data.pages[data.pages.length - 1].total;

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">
        {title}
        <span className="ml-2 text-sm font-normal text-muted-foreground">
          ({total} {total === 1 ? 'tool' : 'tools'})
        </span>
      </h2>

      {tools.length === 0 ? (
        <p className="text-center py-16 text-muted-foreground">No tools in this category yet.</p>
      ) : (
        <div className={GRID}>
          {tools.map(tool => (
            <LazyAIToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}

      <InfiniteScrollTrigger
        onTrigger={fetchNextPage}
        isLoading={isFetchingNextPage}
        hasMore={hasNextPage}
        failed={isFetchNextPageError}
      />
    </div>
  );
}
