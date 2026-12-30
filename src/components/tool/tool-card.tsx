'use client';

import { memo } from 'react';
import { FavoriteBadge } from '@/components/tool/favorite-badge';
import { Icon } from '@/components/ui/icon';
import { ToolLogo } from '@/components/tool/tool-logo';
import { useDetails } from '@/context/details-context';
import { useSaveTool } from '@/hooks/use-save-tool';
import { categoryLabel } from '@/lib/categories';
import { extractDomain } from '@/lib/favicon';
import { kindName, priceLabel } from '@/lib/kinds';
import type { AITool } from '@/types';

interface ToolCardProps {
  tool: AITool;
  /** In a list that mixes kinds, each card says what it is. */
  mixed?: boolean;
}

/** Remembers its result, so loading more does not draw a long list again. */
export const ToolCard = memo(function ToolCard({ tool, mixed = false }: ToolCardProps) {
  const { tool: openTool, openDetails } = useDetails();
  const { saved, toggleSaved } = useSaveTool(tool);

  return (
    <li>
      <article className="tool-card state" data-selected={openTool?.id === tool.id}>
        <div className="flex min-w-0 items-center gap-3 pr-10">
          <FavoriteBadge show={tool.is_favorite}>
            <ToolLogo tool={tool} />
          </FavoriteBadge>
          <div className="min-w-0 flex-1">
            <h3 className="title-medium">
              {/* Covers the whole card, see styles/directory.css */}
              <button type="button" className="tool-card-open" onClick={() => openDetails(tool)}>
                {tool.name}
              </button>
              {tool.is_favorite && <span className="sr-only">Developer favorite</span>}
            </h3>
            <p className="truncate text-muted">{mixed ? kindName(tool) : categoryLabel(tool.category)}</p>
          </div>
        </div>
        <p className="line-clamp-2 text-muted">{tool.description}</p>
        <p className="tool-meta label-medium text-muted">
          {/* A mixed list already shows the format above */}
          {mixed && tool.kind === 'skill' ? categoryLabel(tool.category) : <ToolMeta tool={tool} />}
        </p>
        <button
          type="button"
          className="icon-btn state"
          onClick={toggleSaved}
          aria-pressed={saved}
          aria-label={`Save ${tool.name}`}
        >
          <Icon name={saved ? 'bookmark-fill' : 'bookmark'} />
        </button>
      </article>
    </li>
  );
});

/** The one fact that helps most to compare entries of a kind. */
function ToolMeta({ tool }: { tool: AITool }) {
  if (tool.kind === 'site') return extractDomain(tool.url ?? '');
  if (tool.kind === 'mcp') {
    if (!tool.address && !tool.command) return 'See the official page';
    return (
      <>
        <Icon name={tool.address ? 'cloud' : 'computer'} />
        {tool.address ? 'Online' : 'On your computer'}
      </>
    );
  }
  if (tool.kind === 'skill') return tool.format;
  return (
    <>
      {priceLabel(tool.pricing) || 'Price not listed yet'}
      {tool.student_offer && (
        <>
          {' · '}
          <Icon name="school" />
          Student offer
        </>
      )}
    </>
  );
}

/** Grey shapes in the place of cards that are still loading. Goes inside a .tool-grid list. */
export function ToolCardBones({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <li key={index} className="bones" aria-hidden="true">
      <div className="flex items-center gap-3">
        <span className="bone !size-12 flex-none !rounded-xl" />
        <span className="grid flex-1 gap-2">
          <span className="bone w-[55%]" />
          <span className="bone w-[35%]" />
        </span>
      </div>
      <div className="grid gap-2">
        <span className="bone" />
        <span className="bone w-4/5" />
      </div>
      <span className="bone mt-auto w-1/4" />
    </li>
  ));
}

/** Placeholder cards while a list loads. The text around it says so to screen readers. */
export function ToolGridSkeleton({ count = 9 }: { count?: number }) {
  return (
    <ul className="tool-grid" aria-hidden="true">
      <ToolCardBones count={count} />
    </ul>
  );
}
