import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HydrationBoundary } from '@tanstack/react-query';
import { HomeBrowser, HomeView } from '@/components/browse/home-browser';
import { ListedOn } from '@/components/layout/listed-on';
import { JsonLd } from '@/components/ui/json-ld';
import { KIND_LIST } from '@/lib/kinds';
import { siteData } from '@/lib/structured-data';
import { prefetchTools } from '@/services/prefetch';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const home = await prefetchTools({ lists: [{ favorites: true }], newest: true, facets: KIND_LIST });
  return (
    <div className="page">
      <JsonLd data={siteData()} />
      <h1 className="display mb-6 text-center">Find AI apps, MCP servers and skills</h1>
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
      <ListedOn />
      <footer className="page-footer">
        <Link href="/suggest" className="btn btn-text state">Suggest a tool</Link>
        <Link href="/about" className="btn btn-text state">About</Link>
        <Link href="/privacy" className="btn btn-text state">Privacy</Link>
        <Link href="/terms" className="btn btn-text state">Terms</Link>
      </footer>
    </div>
  );
}
