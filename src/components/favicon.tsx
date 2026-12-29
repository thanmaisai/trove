'use client';

import { useState } from 'react';
import Image from 'next/image';
import { extractDomain } from '@/lib/favicon';

interface FaviconProps {
  url: string;
  name: string;
  size?: number;
  className?: string;
  alt?: string;
}

/** Tool logo, or the first letter of the name when the logo cannot load. */
export function Favicon({ url, name, size = 32, className = '', alt }: FaviconProps) {
  const domain = extractDomain(url);
  // Stored per domain so a reused component starts over for a new tool
  const [failedDomain, setFailedDomain] = useState('');

  if (!domain || failedDomain === domain) {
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
        src={`/api/icon?domain=${encodeURIComponent(domain)}`}
        alt={alt || `${name} logo`}
        width={size}
        height={size}
        className="object-contain"
        onError={() => setFailedDomain(domain)}
        unoptimized
      />
    </div>
  );
}
