import { Suspense } from 'react';
import { HydrationBoundary } from '@tanstack/react-query';
import { KindBrowser, KindView } from '@/components/browse/kind-browser';
import { KINDS } from '@/lib/kinds';
import { prefetchTools } from '@/services/prefetch';
import type { Kind } from '@/types';

/** The page that lists every entry of one kind. Its first entries arrive with it. */
export async function KindPage({ kind }: { kind: Kind }) {
  return (
    <div className="page">
      <div className="page-intro">
        <h1 className="headline-large">{KINDS[kind].title}</h1>
        <p className="body-large text-muted">{KINDS[kind].intro}</p>
      </div>
      <HydrationBoundary state={await prefetchTools({ lists: [{ kind }], facets: [kind] })}>
        <Suspense
          fallback={
            <div className="prerendered">
              <KindView kind={kind} />
            </div>
          }
        >
          <KindBrowser kind={kind} />
        </Suspense>
      </HydrationBoundary>
    </div>
  );
}
