'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Chip, ChipRow } from '@/components/ui/chip';
import { EmptyState, LoadError } from '@/components/ui/empty-state';
import { ToolCard, ToolGridSkeleton } from '@/components/tool/tool-card';
import { useAuth } from '@/context/auth-context';
import { useBookmarks } from '@/context/bookmarks-context';
import { useToolsByIds } from '@/hooks/use-ai-tools';
import { ALL_KINDS, KINDS } from '@/lib/kinds';
import type { Kind } from '@/types';

export function SavedTools() {
  const { bookmarkedTools, isLoading: isLoadingBookmarks } = useBookmarks();
  const { user, isLoading: isLoadingUser, openSignIn } = useAuth();
  const { data = [], isLoading: isLoadingTools, error, refetch } = useToolsByIds(bookmarkedTools);
  const [chosenKind, setChosenKind] = useState<Kind>();

  if (isLoadingBookmarks || isLoadingTools) {
    return (
      <>
        <p className="sr-only">Loading what you saved</p>
        <ToolGridSkeleton count={3} />
      </>
    );
  }
  if (error) return <LoadError what="what you saved" onRetry={refetch} />;

  // The query keeps its last answer while it refetches, so hide what was just removed
  const tools = data.filter(tool => bookmarkedTools.includes(tool.id));
  if (tools.length === 0) {
    return (
      <EmptyState title="Nothing saved yet" text="Tap the bookmark on anything to keep it here.">
        <Link href="/" className="btn btn-filled state">
          Browse Trove
        </Link>
      </EmptyState>
    );
  }

  const kinds = ALL_KINDS.filter(kind => tools.some(tool => tool.kind === kind));
  // Removing the last entry of a kind also takes its chip away
  const kind = chosenKind && kinds.includes(chosenKind) ? chosenKind : undefined;
  const shown = tools.filter(tool => !kind || tool.kind === kind);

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
      {kinds.length > 1 && (
        <ChipRow className="filters !mb-5 !justify-start" label="Type">
          <Chip selected={!kind} onClick={() => setChosenKind(undefined)}>
            All
          </Chip>
          {kinds.map(name => (
            <Chip key={name} selected={name === kind} icon={KINDS[name].icon} onClick={() => setChosenKind(name)}>
              {KINDS[name].title}
            </Chip>
          ))}
        </ChipRow>
      )}
      <h2 className="sr-only">
        <span role="status">{shown.length} saved</span>
      </h2>
      <ul className="tool-grid">
        {shown.map(tool => (
          <ToolCard key={tool.id} tool={tool} mixed />
        ))}
      </ul>
    </>
  );
}
