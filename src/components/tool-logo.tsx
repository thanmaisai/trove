'use client';

import { useState } from 'react';
import Image from 'next/image';
import { extractDomain } from '@/lib/favicon';
import type { AITool } from '@/types';

interface ToolLogoProps {
  tool: Pick<AITool, 'name' | 'url' | 'favicon'>;
  size?: 'small' | 'medium' | 'large';
}

/** Tool logo on a white tile, or the first letter of the name when no logo loads. */
export function ToolLogo({ tool, size = 'medium' }: ToolLogoProps) {
  const domain = extractDomain(tool.url);
  const src = tool.favicon || (domain && `/api/icon?domain=${encodeURIComponent(domain)}`);
  // Stored per address so a reused component starts over for a new tool
  const [failedSrc, setFailedSrc] = useState('');

  return (
    <span className="tool-logo" data-size={size} aria-hidden="true">
      {src && failedSrc !== src ? (
        <Image src={src} alt="" width={64} height={64} onError={() => setFailedSrc(src)} unoptimized />
      ) : (
        tool.name.charAt(0).toUpperCase()
      )}
    </span>
  );
}
