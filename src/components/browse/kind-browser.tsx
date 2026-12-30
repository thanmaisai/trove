'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Chip, ChipRow } from '@/components/ui/chip';
import { ChipMenu } from '@/components/ui/chip-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchBox } from '@/components/browse/search-box';
import { ToolResults } from '@/components/browse/tool-results';
import { useFacets, usePrefetchTools } from '@/hooks/use-ai-tools';
import { categoryIcon, categoryLabel } from '@/lib/categories';
import { FILTERS, KINDS } from '@/lib/kinds';
import { showParams } from '@/lib/url';
import type { ToolsQuery } from '@/services/ai-tools';
import type { Kind } from '@/types';

const SUGGESTION_LIMIT = 8;
// The prerendered page does not know its address yet
const NO_PARAMS = new URLSearchParams();

const SORTS = [
  { value: '', label: 'Newest first' },
  { value: 'name', label: 'Name, A to Z' },
];

/** The URL holds the filters, so links, search and the Back button all agree. */
function readQuery(kind: Kind, params: URLSearchParams): ToolsQuery {
  const active = FILTERS[kind].filter(({ param, value }) => params.get(param) === value);
  return {
    kind,
    category: params.get('category') ?? '',
    search: params.get('q') ?? '',
    filters: Object.fromEntries(active.map(({ param, value }) => [param, value])),
    ...(params.get('sort') === 'name' && { sort: 'name' }),
  };
}

export function KindBrowser({ kind }: { kind: Kind }) {
  return <KindView kind={kind} params={useSearchParams()} />;
}

/** Search, filters and the list for one kind of entry. */
export function KindView({ kind, params = NO_PARAMS }: { kind: Kind; params?: URLSearchParams }) {
  const router = useRouter();
  const prefetch = usePrefetchTools();
  const listRef = useRef<HTMLDivElement>(null);
  const { path, many } = KINDS[kind];
  const { data: facets } = useFacets(kind);
  const query = readQuery(kind, params);
  const { category = '', search = '', filters: active = {} } = query;

  const withChange = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    return next;
  };
  const show = (name: string, value: string) => {
    showParams(path, withChange(name, value));
    // The filters stay in view far down the list, and the new list starts at its top
    const list = listRef.current;
    const filters = list?.previousElementSibling;
    if (list && filters && list.getBoundingClientRect().top < filters.getBoundingClientRect().bottom) {
      list.scrollIntoView();
    }
  };
  const loadAhead = (name: string, value: string) => prefetch(readQuery(kind, withChange(name, value)));

  const categories = facets?.categories ?? [];
  const filters = FILTERS[kind].filter(
    filter => active[filter.param] === filter.value || facets?.examples.some(filter.matches)
  );
  const isFiltered = category !== '' || Object.keys(active).length > 0;

  return (
    <>
      <search>
        <SearchBox
          key={kind}
          kind={kind}
          search={search}
          onSearch={value => show('q', value)}
          suggestions={categories.slice(0, SUGGESTION_LIMIT).map(name => ({
            key: name,
            icon: categoryIcon(name),
            label: categoryLabel(name),
            select: () => show('category', name),
          }))}
        />
      </search>

      <div className="toolbar">
        <ChipRow label="Filters">
          <ChipMenu
            label="Category"
            icon="category"
            options={[
              { value: '', label: 'All categories' },
              ...categories
                .map(name => ({ value: name, label: categoryLabel(name), icon: categoryIcon(name) }))
                .sort((a, b) => a.label.localeCompare(b.label)),
            ]}
            value={category}
            onSelect={value => show('category', value)}
            onIntent={value => loadAhead('category', value)}
          />
          {filters.map(({ param, value, label }) => {
            const selected = active[param] === value;
            const next = selected ? '' : value;
            return (
              <Chip
                key={label}
                selected={selected}
                onClick={() => show(param, next)}
                onIntent={() => loadAhead(param, next)}
              >
                {label}
              </Chip>
            );
          })}
          {/* A search shows the best matches first */}
          {!search && (
            <div className="toolbar-end">
              <ChipMenu
                label="Sort"
                icon="sort"
                options={SORTS}
                value={query.sort ?? ''}
                onSelect={value => show('sort', value)}
                onIntent={value => loadAhead('sort', value)}
              />
            </div>
          )}
        </ChipRow>
      </div>

      <div ref={listRef} className="list-start">
        <h2 className={search ? 'title-medium mb-3' : 'sr-only'}>{search ? `Results for “${search}”` : `All ${many}`}</h2>
        <ToolResults
          query={query}
          what={many}
          empty={
            <EmptyState
              title={`No ${many} match`}
              text={isFiltered ? 'Remove a filter to see more.' : 'Try a different word, or look in everything.'}
            >
              <button
                type="button"
                className="btn btn-tonal state"
                onClick={() =>
                  isFiltered || !search
                    ? showParams(path, new URLSearchParams())
                    : router.push(`/?q=${encodeURIComponent(search)}`)
                }
              >
                {isFiltered || !search ? 'Clear filters' : 'Search all of Trove'}
              </button>
              <Link href="/suggest" className="btn btn-text state">Suggest what is missing</Link>
            </EmptyState>
          }
        />
      </div>
    </>
  );
}
