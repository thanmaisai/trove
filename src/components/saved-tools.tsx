'use client';

import Link from 'next/link';
import { BrandMark } from '@/components/brand-mark';
import { ToolCard, ToolGridSkeleton } from '@/components/tool-card';
import { useAuth } from '@/context/auth-context';
import { useBookmarks } from '@/context/bookmarks-context';
import { useToolsByIds } from '@/hooks/use-ai-tools';

export function SavedTools() {
  const { bookmarkedTools, isLoading: isLoadingBookmarks } = useBookmarks();
  const { user, isLoading: isLoadingUser, openSignIn } = useAuth();
  const { data = [], isLoading: isLoadingTools, error, refetch } = useToolsByIds(bookmarkedTools);

  if (isLoadingBookmarks || isLoadingTools) return <ToolGridSkeleton count={3} />;
  if (error) {
    return (
      <div className="empty" role="alert">
        <BrandMark />
        <h2 className="headline-small">Could not load your saved tools</h2>
        <p className="mt-2 mb-6 text-muted">Check your connection, then try again.</p>
        <button type="button" className="btn btn-tonal state" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  // The query keeps its last answer while it refetches, so hide what was just removed
  const tools = data.filter(tool => bookmarkedTools.includes(tool.id));
  if (tools.length === 0) {
    return (
      <div className="empty">
        <BrandMark />
        <h2 className="headline-small">Nothing saved yet</h2>
        <p className="mt-2 mb-6 text-muted">Tap the bookmark on any tool to keep it here.</p>
        <Link href="/" className="btn btn-filled state">
          Browse tools
        </Link>
      </div>
    );
  }

  return (
    <>
      {!user && !isLoadingUser && (
        <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-container py-3 pr-3 pl-5">
          <p className="min-w-60 flex-1">These are saved in this browser only. Sign in to have them on every device.</p>
          <button type="button" className="btn btn-tonal state" onClick={openSignIn}>
            Sign in
          </button>
        </div>
      )}
      <ul className="tool-grid">
        {tools.map(tool => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </ul>
    </>
  );
}
