import { ReactNode } from 'react';
import { Navbar } from '@/components/navbar';

export function TextPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-32 pb-20 max-w-2xl">
        <h1 className="text-3xl font-bold mb-8">{title}</h1>
        <div className="space-y-4 leading-relaxed text-muted-foreground [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:pt-4">
          {children}
        </div>
      </main>
    </div>
  );
}
