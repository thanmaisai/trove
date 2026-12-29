import { Suspense } from 'react';
import { KindBrowser } from '@/components/kind-browser';
import { SearchPlaceholder } from '@/components/search-placeholder';
import { KINDS } from '@/lib/kinds';
import type { Kind } from '@/types';

/** The page that lists every entry of one kind. */
export function KindPage({ kind }: { kind: Kind }) {
  return (
    <div className="page">
      <div className="page-intro">
        <h1 className="headline-large">{KINDS[kind].title}</h1>
        <p className="body-large text-muted">{KINDS[kind].intro}</p>
      </div>
      <Suspense fallback={<SearchPlaceholder />}>
        <KindBrowser kind={kind} />
      </Suspense>
    </div>
  );
}
