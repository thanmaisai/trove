import { Suspense } from 'react';
import Link from 'next/link';
import { HydrationBoundary } from '@tanstack/react-query';
import { HomeBrowser, HomeView } from '@/components/browse/home-browser';
import { KIND_LIST } from '@/lib/kinds';
import { prefetchTools } from '@/services/prefetch';

export default async function Home() {
  const home = await prefetchTools({ lists: [{ favorites: true }], newest: true, facets: KIND_LIST });
  return (
    <div className="page">
      <h1 className="display mb-6 text-center">Find the right AI tool</h1>
      <HydrationBoundary state={home}>
        <Suspense
          fallback={
            <div className="prerendered">
              <HomeView />
            </div>
          }
        >
          <HomeBrowser />
        </Suspense>
      </HydrationBoundary>
      <footer className="page-footer">
        <Link href="/suggest" className="btn btn-text state">Suggest a tool</Link>
        <Link href="/about" className="btn btn-text state">About</Link>
        <Link href="/privacy" className="btn btn-text state">Privacy</Link>
        <Link href="/terms" className="btn btn-text state">Terms</Link>
      </footer>
    </div>
  );
}
