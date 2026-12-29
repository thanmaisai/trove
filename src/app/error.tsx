'use client';

import { useEffect } from 'react';
import { BrandMark } from '@/components/brand-mark';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Page error:', error);
  }, [error]);

  return (
    <div className="page">
      <div className="empty">
        <BrandMark />
        <h1 className="headline-small">Something went wrong</h1>
        <p className="text-muted mt-2 mb-6">This page could not be shown. Please try again.</p>
        <button type="button" className="btn btn-filled state" onClick={() => reset()}>
          Try again
        </button>
      </div>
    </div>
  );
}
