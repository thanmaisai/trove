'use client';

import type { ReactNode } from 'react';
import { LoadError } from '@/components/empty-state';
import { InfiniteScrollTrigger } from '@/components/infinite-scroll-trigger';
import { ToolCard, ToolCardBones, ToolGridSkeleton } from '@/components/tool-card';
import { useInfiniteTools } from '@/hooks/use-ai-tools';
import { PAGE_SIZE, type ToolsQuery } from '@/services/aiToolsService';

// A whole page of placeholders would push the button far down
const MAX_PLACEHOLDERS = 8;

interface ResultCountProps {
  query: ToolsQuery;
  loading: string;
  children: (total: number) => string;
}

/** Heading of a list. It stays on the page while the list changes, so screen readers read out the new count. */
export function ResultCount({ query, loading, children }: ResultCountProps) {
  const { data, isPending } = useInfiniteTools(query);
  return (
    <h2 className="title-medium">
      {isPending && loading}
      <span role="status">{data && children(data.pages[0].total)}</span>
    </h2>
  );
}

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
  const { data, isPending, refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useInfiniteTools(query);

  if (isPending) return <ToolGridSkeleton />;
  if (!data) return <LoadError what={what} onRetry={refetch} />;

  const tools = data.pages.flatMap(page => page.tools);
  const total = data.pages[data.pages.length - 1].total;
  if (tools.length === 0) return empty;

  return (
    <>
      <ul className="tool-grid">
        {tools.map(tool => (
          <ToolCard key={tool.id} tool={tool} mixed={mixed} />
        ))}
        {isFetchingNextPage && <ToolCardBones count={Math.min(total - tools.length, MAX_PLACEHOLDERS)} />}
      </ul>
      <InfiniteScrollTrigger
        onTrigger={fetchNextPage}
        isLoading={isFetchingNextPage}
        hasMore={hasNextPage}
        failed={isFetchNextPageError}
      />
      {!hasNextPage && total > PAGE_SIZE && (
        <p className="list-end">
          That’s all {total} {what}
        </p>
      )}
    </>
  );
}
