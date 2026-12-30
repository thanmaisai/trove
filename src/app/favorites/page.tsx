import type { Metadata } from 'next';
import { HydrationBoundary } from '@tanstack/react-query';
import { FavoriteTools } from '@/components/browse/favorite-tools';
import { SavedTabs } from '@/components/browse/saved-tabs';
import { prefetchTools } from '@/services/prefetch';

export const metadata: Metadata = {
  title: 'Developer favorites',
  description: 'Favorite things from across the web, picked by the developer of Trove.',
  alternates: { canonical: '/favorites' },
};

export default async function FavoritesPage() {
  const favorites = { favorites: true };
  return (
    <div className="page">
      <h1 className="headline-large mb-3">Developer favorites</h1>
      <SavedTabs />
      <HydrationBoundary state={await prefetchTools({ lists: [favorites], counts: [favorites] })}>
        <FavoriteTools />
      </HydrationBoundary>
    </div>
  );
}
