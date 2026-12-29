'use client';

import { useRouter } from 'next/navigation';
import { Icon } from '@/components/icon';
import { Sheet } from '@/components/sheet';
import { ToolLogo } from '@/components/tool-logo';
import { useDetails } from '@/context/details-context';
import { useSaveTool } from '@/hooks/use-save-tool';
import { categoryLabel } from '@/lib/categories';
import type { AITool } from '@/types';

/** Details of the open tool, if there is one. */
export function ToolDetails() {
  const { tool, closeDetails } = useDetails();
  if (!tool) return null;
  return (
    <Sheet title="Details" onClose={closeDetails}>
      <DetailsContent key={tool.id} tool={tool} onClose={closeDetails} />
    </Sheet>
  );
}

function DetailsContent({ tool, onClose }: { tool: AITool; onClose: () => void }) {
  const router = useRouter();
  const { saved, toggleSaved } = useSaveTool(tool);

  return (
    <>
      <ToolLogo tool={tool} size="large" />
      <h3 className="headline-small mt-4">{tool.name}</h3>
      <p className="text-muted">
        {categoryLabel(tool.category)}, {tool.pricing.toLowerCase()}
      </p>

      <div className="my-5 flex flex-wrap gap-2">
        <a href={tool.url} target="_blank" rel="noopener noreferrer" className="btn btn-filled state">
          <Icon name="open_in_new" />
          Visit website
        </a>
        <button type="button" className="btn btn-tonal state" onClick={toggleSaved} aria-pressed={saved}>
          <Icon name={saved ? 'bookmark-fill' : 'bookmark'} />
          {saved ? 'Saved' : 'Save'}
        </button>
      </div>

      <p className="body-large">{tool.description}</p>

      {!!tool.features?.length && (
        <>
          <h4 className="title-small mt-6 mb-2">Features</h4>
          <ul>
            {tool.features.map(feature => (
              <li key={feature} className="flex gap-3 py-1.5">
                <Icon name="check" className="size-5 text-primary" />
                {feature}
              </li>
            ))}
          </ul>
        </>
      )}

      {tool.tags.length > 0 && (
        <>
          <h4 className="title-small mt-6 mb-2">Find similar</h4>
          <div className="chips">
            {tool.tags.map(tag => (
              <button
                key={tag}
                type="button"
                className="chip state"
                onClick={() => {
                  onClose();
                  router.push(`/?q=${encodeURIComponent(tag)}`);
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
