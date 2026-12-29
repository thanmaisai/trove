'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Chip, ChipRow } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { SearchBox } from '@/components/search-box';
import { ResultCount, ToolResults } from '@/components/tool-results';
import { useFacets } from '@/hooks/use-ai-tools';
import { categoryIcon, categoryLabel } from '@/lib/categories';
import { countLabel, FILTERS, KINDS } from '@/lib/kinds';
import type { ToolsQuery } from '@/services/aiToolsService';
import type { Kind } from '@/types';

/** Search, filters and the list for one kind of entry. */
export function KindBrowser({ kind }: { kind: Kind }) {
  const router = useRouter();
  const params = useSearchParams();
  const { path, many } = KINDS[kind];
  const { data: facets = [] } = useFacets(kind);

  // The URL holds the filters, so links, search and the Back button all agree
  const category = params.get('category') ?? '';
  const search = params.get('q') ?? '';
  const active = FILTERS[kind].filter(({ param, value }) => params.get(param) === value);
  const query: ToolsQuery = {
    kind,
    category,
    search,
    filters: Object.fromEntries(active.map(({ param, value }) => [param, value])),
  };

  const show = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    router.push(next.size ? `${path}?${next}` : path, { scroll: false });
  };

  const categories = [...new Set(facets.map(facet => facet.category))].sort();
  const filters = FILTERS[kind].filter(filter => active.includes(filter) || facets.some(filter.matches));
  const isFiltered = category !== '' || active.length > 0;

  return (
    <>
      <search>
        <SearchBox
          key={kind}
          kind={kind}
          search={search}
          onSearch={value => show({ q: value })}
          suggestions={categories.map(name => ({
            key: name,
            icon: categoryIcon(name),
            label: categoryLabel(name),
            select: () => show({ category: name }),
          }))}
        />

        <ChipRow className="filters" label="Category">
          <Chip selected={!category} icon="apps" onClick={() => show({ category: '' })}>
            All
          </Chip>
          {categories.map(name => (
            <Chip
              key={name}
              selected={category === name}
              icon={categoryIcon(name)}
              onClick={() => show({ category: name })}
            >
              {categoryLabel(name)}
            </Chip>
          ))}
        </ChipRow>

        <div className="list-head">
          <ResultCount query={query} loading={`Loading ${many}…`}>
            {total =>
              `${category ? `${categoryLabel(category)}, ` : ''}${countLabel(kind, total)}${search ? ` for “${search}”` : ''}`
            }
          </ResultCount>
          <ChipRow label="Filters">
            {filters.map(filter => {
              const selected = active.includes(filter);
              return (
                <Chip
                  key={filter.label}
                  selected={selected}
                  onClick={() => show({ [filter.param]: selected ? '' : filter.value })}
                >
                  {filter.label}
                </Chip>
              );
            })}
          </ChipRow>
        </div>
      </search>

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
              onClick={() => router.push(isFiltered || !search ? path : `/?q=${encodeURIComponent(search)}`)}
            >
              {isFiltered || !search ? 'Clear filters' : 'Search all of Trove'}
            </button>
          </EmptyState>
        }
      />
    </>
  );
}
