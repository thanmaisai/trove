'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { BrandMark } from '@/components/brand-mark';
import { Icon } from '@/components/icon';
import { InfiniteScrollTrigger } from '@/components/infinite-scroll-trigger';
import { SearchBox } from '@/components/search-box';
import { ToolCard, ToolGridSkeleton } from '@/components/tool-card';
import { useCategories, useInfiniteTools } from '@/hooks/use-ai-tools';
import { categoryIcon, categoryLabel } from '@/lib/categories';

/** Search, category filters and the list of matching tools. */
export function ToolBrowser() {
  const router = useRouter();
  const params = useSearchParams();
  // The URL holds the filters, so links, search and the Back button all agree
  const category = params.get('category') || 'All';
  const search = params.get('q') || '';
  const { data: categories = [] } = useCategories();

  const show = (next: { category?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (next.category && next.category !== 'All') query.set('category', next.category);
    if (next.search) query.set('q', next.search);
    router.push(query.size ? `/?${query}` : '/', { scroll: false });
  };

  return (
    <>
      <SearchBox
        search={search}
        onSearch={value => show({ category, search: value })}
        onCategory={value => show({ category: value })}
      />

      <div className="chips filters" role="group" aria-label="Category">
        {['All', ...categories].map(name => (
          <button
            key={name}
            type="button"
            className="chip state"
            aria-pressed={category === name}
            onClick={() => show({ category: name, search })}
          >
            <Icon name={category === name ? 'check' : name === 'All' ? 'apps' : categoryIcon(name)} />
            {name === 'All' ? 'All' : categoryLabel(name)}
          </button>
        ))}
      </div>

      <ToolList key={`${category} ${search}`} category={category} search={search} onReset={() => show({})} />
    </>
  );
}

function ToolList({ category, search, onReset }: { category: string; search: string; onReset: () => void }) {
  const { data, isPending, refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useInfiniteTools(category, search);

  if (isPending) return <ToolGridSkeleton />;
  if (!data) {
    return (
      <div className="empty" role="alert">
        <BrandMark />
        <h2 className="headline-small">Could not load the tools</h2>
        <p className="mt-2 mb-6 text-muted">Check your connection, then try again.</p>
        <button type="button" className="btn btn-tonal state" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const tools = data.pages.flatMap(page => page.tools);
  const total = data.pages[data.pages.length - 1].total;
  if (tools.length === 0) {
    return (
      <div className="empty">
        <BrandMark />
        <h2 className="headline-small">No tools match</h2>
        <p className="mt-2 mb-6 text-muted">Try a different word or another category.</p>
        <button type="button" className="btn btn-tonal state" onClick={onReset}>
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <>
      <h2 className="title-medium mb-3" role="status">
        {category !== 'All' && `${categoryLabel(category)}, `}
        {total} {total === 1 ? 'tool' : 'tools'}
        {search && ` for “${search}”`}
      </h2>
      <ul className="tool-grid">
        {tools.map(tool => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </ul>
      <InfiniteScrollTrigger
        onTrigger={fetchNextPage}
        isLoading={isFetchingNextPage}
        hasMore={hasNextPage}
        failed={isFetchNextPageError}
      />
    </>
  );
}
