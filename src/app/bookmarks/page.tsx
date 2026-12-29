import type { Metadata } from 'next';
import { SavedTabs } from '@/components/saved-tabs';
import { SavedTools } from '@/components/saved-tools';

export const metadata: Metadata = { title: 'Saved' };

export default function BookmarksPage() {
  return (
    <div className="page">
      <h1 className="headline-large mb-3">Saved</h1>
      <SavedTabs />
      <SavedTools />
    </div>
  );
}
