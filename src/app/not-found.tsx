import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/brand-mark';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="page">
      <div className="empty">
        <BrandMark />
        <h1 className="headline-small">Page not found</h1>
        <p className="text-muted mt-2 mb-6">This page does not exist or has moved.</p>
        <Link href="/" className="btn btn-filled state">Browse tools</Link>
      </div>
    </div>
  );
}
