'use client';

import { Icon } from '@/components/icon';
import { ToolLogo } from '@/components/tool-logo';
import { useDetails } from '@/context/details-context';
import { useSaveTool } from '@/hooks/use-save-tool';
import { categoryLabel } from '@/lib/categories';
import type { AITool } from '@/types';

export function ToolCard({ tool }: { tool: AITool }) {
  const { tool: openTool, openDetails } = useDetails();
  const { saved, toggleSaved } = useSaveTool(tool);

  return (
    <li className="tool-card" data-selected={openTool?.id === tool.id}>
      <button type="button" className="tool-card-open state" onClick={() => openDetails(tool)}>
        <span className="flex min-w-0 items-center gap-3 pr-10">
          <ToolLogo tool={tool} />
          <span className="min-w-0">
            <span className="title-medium block truncate">{tool.name}</span>
            <span className="block text-muted">{categoryLabel(tool.category)}</span>
          </span>
        </span>
        <span className="line-clamp-2 text-muted">{tool.description}</span>
        <span className="label-medium mt-auto text-muted">{tool.pricing}</span>
      </button>
      <button type="button" className="icon-btn state" onClick={toggleSaved} aria-pressed={saved} aria-label={`Save ${tool.name}`}>
        <Icon name={saved ? 'bookmark-fill' : 'bookmark'} />
      </button>
    </li>
  );
}

/** Placeholder cards while tools load. */
export function ToolGridSkeleton({ count = 9 }: { count?: number }) {
  return (
    <div className="tool-grid" role="status" aria-label="Loading tools">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="skeleton" />
      ))}
    </div>
  );
}
