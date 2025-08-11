'use client';

import React from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void; }) {
  React.useEffect(() => {
    console.error('Global error:', error);
  }, [error]);

  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
          <div className="max-w-md w-full glass-card border border-border/20 rounded-xl p-8 text-center">
            <div className="text-5xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4">An unexpected error occurred. Please try again.</p>
            <button
              onClick={() => reset()}
              className="px-4 py-2 rounded-lg bg-gradient-primary text-white font-medium shadow-sm hover:shadow-glow transition-all"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

