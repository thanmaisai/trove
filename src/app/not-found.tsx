'use client';

import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
      <div className="max-w-md w-full glass-card border border-border/20 rounded-xl p-8 text-center">
        <div className="text-5xl mb-4">🔎</div>
        <h2 className="text-2xl font-bold mb-2">Page not found</h2>
        <p className="text-muted-foreground mb-4">The page you are looking for does not exist.</p>
        <Link href="/" className="px-4 py-2 rounded-lg bg-gradient-primary text-white font-medium shadow-sm hover:shadow-glow transition-all">Go home</Link>
      </div>
    </div>
  );
}

