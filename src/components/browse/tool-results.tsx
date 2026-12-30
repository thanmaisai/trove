'use client';

import type { ReactNode } from 'react';
import { LoadError } from '@/components/ui/empty-state';
import { InfiniteScrollTrigger } from '@/components/ui/infinite-scroll-trigger';
import { ToolCard, ToolCardBones, ToolGridSkeleton } from '@/components/tool/tool-card';
import { useInfiniteTools } from '@/hooks/use-ai-tools';
import { PAGE_SIZE, type ToolsQuery } from '@/services/ai-tools';

// A whole page of placeholders would push the button far down
const PLACEHOLDERS = 8;

interface ToolResultsProps {
  query: ToolsQuery;
  /** What the list holds, for example "MCP servers". */
  what: string;
  mixed?: boolean;
  /** Shows instead of an empty list. */
  empty: ReactNode;
}

/** The entries that match a query. More of them load while scrolling. */
export function ToolResults({ query, what, mixed, empty }: ToolResultsProps) {
  const list = useInfiniteTools(query);
  const { data, isPending, isPlaceholderData, hasNextPage, isFetchingNextPage } = list;
  const tools = data?.pages.flatMap(page => page.tools) ?? [];

  return (
    <>
      {/* Stays on the page while the list changes, so screen readers hear about it */}
      <p className="sr-only" role="status">
        {isPending || isPlaceholderData ? `Loading ${what}` : tools.length > 0 && `Showing ${what}`}
      </p>
      {isPending ? (
        <ToolGridSkeleton />
      ) : !data ? (
        <LoadError what={what} onRetry={list.refetch} />
      ) : tools.length === 0 ? (
        !isPlaceholderData && empty
      ) : (
        <>
          <ul className="tool-grid" aria-busy={isPlaceholderData}>
            {tools.map(tool => (
              <ToolCard key={tool.id} tool={tool} mixed={mixed} />
            ))}
            {isFetchingNextPage && <ToolCardBones count={PLACEHOLDERS} />}
          </ul>
          <InfiniteScrollTrigger
            onTrigger={list.fetchNextPage}
            isLoading={isFetchingNextPage || isPlaceholderData}
            hasMore={hasNextPage}
            failed={list.isFetchNextPageError}
          />
          {!hasNextPage && tools.length > PAGE_SIZE && <p className="list-end">You’ve seen all of these {what}</p>}
        </>
      )}
    </>
  );
}
