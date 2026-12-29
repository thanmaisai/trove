import { ToolGridSkeleton } from '@/components/tool-card';

/** Holds the place of the search bar and the list until the page can read its address. */
export function SearchPlaceholder() {
  return (
    <>
      <p className="sr-only">Loading</p>
      <div className="search-slot">
        <div className="search h-14" />
      </div>
      <div className="mb-7 h-8" />
      <ToolGridSkeleton />
    </>
  );
}
