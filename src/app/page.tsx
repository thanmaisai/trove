import { Suspense } from 'react';
import Link from 'next/link';
import { HomeBrowser } from '@/components/home-browser';
import { SearchPlaceholder } from '@/components/search-placeholder';

export default function Home() {
  return (
    <div className="page">
      <h1 className="display mb-6 text-center">Find the right AI tool</h1>
      <Suspense fallback={<SearchPlaceholder />}>
        <HomeBrowser />
      </Suspense>
      <footer className="page-footer">
        <Link href="/about" className="btn btn-text state">About</Link>
        <Link href="/privacy" className="btn btn-text state">Privacy</Link>
        <Link href="/terms" className="btn btn-text state">Terms</Link>
      </footer>
    </div>
  );
}
