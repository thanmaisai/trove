import type { Metadata } from 'next';
import { FavoriteTools } from '@/components/favorite-tools';
import { SavedTabs } from '@/components/saved-tabs';

export const metadata: Metadata = {
  title: 'Developer favorites',
  description: 'Favorite things from across the web, picked by the developer of Trove.',
};

export default function FavoritesPage() {
  return (
    <div className="page">
      <h1 className="headline-large mb-3">Developer favorites</h1>
      <SavedTabs />
      <FavoriteTools />
    </div>
  );
}
