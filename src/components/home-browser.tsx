'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Chip, ChipRow } from '@/components/chip';
import { EmptyState, LoadError } from '@/components/empty-state';
import { SearchBox } from '@/components/search-box';
import { ToolCard, ToolCardBones } from '@/components/tool-card';
import { ResultCount, ToolResults } from '@/components/tool-results';
import { useInfiniteTools, useKindCounts } from '@/hooks/use-ai-tools';
import { KIND_LIST, KINDS } from '@/lib/kinds';
import type { ToolsQuery } from '@/services/aiToolsService';
import type { Kind } from '@/types';

const SHELF_SIZE = 6;

/** Search over everything. Without a search, a shelf for each kind. */
export function HomeBrowser() {
  const router = useRouter();
  const params = useSearchParams();
  const search = params.get('q') ?? '';
  const type = KIND_LIST.find(kind => kind === params.get('type'));

  const show = (q: string, kind?: Kind) => {
    const next = new URLSearchParams({ ...(q && { q }), ...(kind && { type: kind }) });
    router.push(next.size ? `/?${next}` : '/', { scroll: false });
  };

  return (
    <>
      <search>
        <SearchBox
          search={search}
          onSearch={value => show(value)}
          suggestions={KIND_LIST.map(kind => ({
            key: kind,
            icon: KINDS[kind].icon,
            label: KINDS[kind].title,
            detail: KINDS[kind].intro,
            select: () => router.push(KINDS[kind].path),
          }))}
        />
        {search && <TypeFilter search={search} type={type} onSelect={kind => show(search, kind)} />}
      </search>

      {search ? (
        <SearchResults query={{ kind: type, search }} onClear={() => show('')} />
      ) : (
        <div className="shelves">
          {KIND_LIST.map(kind => (
            <Shelf key={kind} kind={kind} />
          ))}
        </div>
      )}
    </>
  );
}

interface TypeFilterProps {
  search: string;
  type?: Kind;
  onSelect: (kind?: Kind) => void;
}

function TypeFilter({ search, type, onSelect }: TypeFilterProps) {
  const counts = useKindCounts(search);
  const total = counts && KIND_LIST.reduce((sum, kind) => sum + counts[kind], 0);
  // Keeps its height while the counts load, so the results below do not jump
  if (!counts) return <div className="mb-7 h-8" />;
  if (total === 0) return null;

  return (
    <ChipRow className="filters" label="Type">
      <Chip selected={!type} onClick={() => onSelect()}>
        All {total}
      </Chip>
      {KIND_LIST.filter(kind => counts[kind] > 0 || kind === type).map(kind => (
        <Chip key={kind} selected={kind === type} icon={KINDS[kind].icon} onClick={() => onSelect(kind)}>
          {KINDS[kind].title} {counts[kind]}
        </Chip>
      ))}
    </ChipRow>
  );
}

function SearchResults({ query, onClear }: { query: ToolsQuery; onClear: () => void }) {
  return (
    <>
      <div className="list-head">
        <ResultCount query={query} loading="Searching…">
          {total => `${total} ${total === 1 ? 'result' : 'results'} for “${query.search}”`}
        </ResultCount>
      </div>
      <ToolResults
        query={query}
        what="results"
        mixed
        empty={
          <EmptyState title="Nothing matches" text="Try a different word.">
            <button type="button" className="btn btn-tonal state" onClick={onClear}>
              Clear search
            </button>
          </EmptyState>
        }
      />
    </>
  );
}

/** The first entries of a kind, with a link to the rest. */
function Shelf({ kind }: { kind: Kind }) {
  const { path, title, intro, many } = KINDS[kind];
  const { data, isPending, refetch } = useInfiniteTools({ kind, category: '', search: '', filters: {} });
  const total = data?.pages[0].total;

  return (
    <section>
      <div className="shelf-head">
        <div>
          <h2 className="title-large">{title}</h2>
          <p className="text-muted">{intro}</p>
        </div>
        <Link href={path} className="btn btn-text state">
          See all {total}
          <span className="sr-only"> {many}</span>
        </Link>
      </div>
      {!isPending && !data ? (
        <LoadError what={many} onRetry={refetch} />
      ) : (
        <ul className="shelf-grid" aria-busy={isPending}>
          {data ? (
            data.pages[0].tools.slice(0, SHELF_SIZE).map(tool => <ToolCard key={tool.id} tool={tool} />)
          ) : (
            <ToolCardBones count={SHELF_SIZE} />
          )}
        </ul>
      )}
    </section>
  );
}
