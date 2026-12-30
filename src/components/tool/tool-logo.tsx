'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Icon } from '@/components/ui/icon';
import { categoryIcon } from '@/lib/categories';
import { extractDomain } from '@/lib/favicon';
import type { AITool } from '@/types';

interface ToolLogoProps {
  tool: Pick<AITool, 'kind' | 'name' | 'url' | 'favicon' | 'category'>;
  size?: 'small' | 'medium' | 'large';
  /** Loads the logo right away, for animations that show it from the start. */
  eager?: boolean;
}

/** Address of the logo. A favicon that is a website instead of an image stands for the icon of that site. */
function logoSource({ url, favicon }: ToolLogoProps['tool']): string {
  if (favicon && !/^https?:\/\/[^/]+\/?$/.test(favicon)) return favicon;
  const domain = extractDomain(favicon || url || '');
  return domain && `/api/icon?domain=${encodeURIComponent(domain)}`;
}

/**
 * Logo on a white tile, or the first letter of the name when no logo loads.
 * Skills have no logo of their own, so they show the icon of their category.
 */
export function ToolLogo({ tool, size = 'medium', eager = false }: ToolLogoProps) {
  const src = logoSource(tool);
  // Stored per address so a reused component starts over for a new tool
  const [failedSrc, setFailedSrc] = useState('');

  if (tool.kind === 'skill' && !tool.favicon) {
    return (
      <span className="tool-logo" data-size={size} data-kind="skill" aria-hidden="true">
        <Icon name={categoryIcon(tool.category)} />
      </span>
    );
  }

  return (
    <span className="tool-logo" data-size={size} aria-hidden="true">
      {src && failedSrc !== src ? (
        <Image src={src} alt="" width={64} height={64} loading={eager ? 'eager' : 'lazy'} onError={() => setFailedSrc(src)} unoptimized />
      ) : (
        tool.name.charAt(0).toUpperCase()
      )}
    </span>
  );
}
