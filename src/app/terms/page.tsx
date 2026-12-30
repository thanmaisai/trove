import type { Metadata } from 'next';
import { TextPage } from '@/components/layout/text-page';

export const metadata: Metadata = {
  title: 'Terms of service',
  description: 'The rules for using Trove, and what to know about the tools it lists.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <TextPage title="Terms of service">
      <h2>The directory</h2>
      <p>
        Trove lists tools made by other companies. Descriptions and prices can be out of date, so check the
        tool&apos;s own website before you rely on them.
      </p>
      <h2>Your use</h2>
      <p>Do not try to break the site, overload it, or access another person&apos;s account.</p>
      <h2>No warranty</h2>
      <p>The site is provided as is. We may change it or remove listings at any time.</p>
    </TextPage>
  );
}
