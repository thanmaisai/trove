import { Suspense } from 'react';
import { ToolBrowser } from '@/components/tool-browser';
import { ToolGridSkeleton } from '@/components/tool-card';

export default function Home() {
  return (
    <div className="page">
      <h1 className="display mb-6 text-center">Find the right AI tool</h1>
      <Suspense
        fallback={
          <>
            <div className="search-slot">
              <div className="search h-14" />
            </div>
            <div className="mb-7 h-8" />
            <ToolGridSkeleton />
          </>
        }
      >
        <ToolBrowser />
      </Suspense>
    </div>
  );
}
