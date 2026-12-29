'use client';

import { useState } from 'react';
import Image from 'next/image';
import { extractDomain, getFaviconUrl, getDuckDuckGoFaviconUrl } from '@/lib/favicon';

interface FaviconProps {
  url: string;
  name: string;
  size?: number;
  className?: string;
  alt?: string;
}

/** Tool logo. Tries each icon service in turn, then shows the first letter of the name. */
export function Favicon({ url, name, size = 32, className = '', alt }: FaviconProps) {
  const domain = extractDomain(url);
  // Failures are stored per domain so a reused component starts over for a new tool
  const [failed, setFailed] = useState({ domain, count: 0 });
  const failedCount = failed.domain === domain ? failed.count : 0;

  const sources = domain ? [getFaviconUrl(domain), getDuckDuckGoFaviconUrl(domain)] : [];
  const src = sources[failedCount];

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20 rounded-md ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="text-sm font-bold gradient-text">{name?.charAt(0).toUpperCase() || 'A'}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-md ${className}`} style={{ width: size, height: size }}>
      <Image
        key={src}
        src={src}
        alt={alt || `${name} logo`}
        width={size}
        height={size}
        className="object-contain"
        onError={() => setFailed({ domain, count: failedCount + 1 })}
        unoptimized
      />
    </div>
  );
}
