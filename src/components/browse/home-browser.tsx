'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Chip, ChipRow } from '@/components/ui/chip';
import { EmptyState, LoadError } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { SearchBox } from '@/components/browse/search-box';
import { ToolCard, ToolCardBones } from '@/components/tool/tool-card';
import { ToolResults } from '@/components/browse/tool-results';
import { useFacets, useInfiniteTools, useNewTools, usePrefetchTools } from '@/hooks/use-ai-tools';
import { categoryIcon, categoryLabel } from '@/lib/categories';
import { KIND_LIST, KINDS } from '@/lib/kinds';
import { showParams } from '@/lib/url';
import { SHELF_SIZE } from '@/services/ai-tools';
import type { Kind } from '@/types';

// The rest are in the filter of the page of the kind
const CATEGORY_LIMIT = 6;
// The prerendered page does not know its address yet
const NO_PARAMS = new URLSearchParams();

export function HomeBrowser() {
  return <HomeView params={useSearchParams()} />;
}

/** Search over everything. Without a search: favorites, new entries and the categories. */
export function HomeView({ params = NO_PARAMS }: { params?: URLSearchParams }) {
  const router = useRouter();
  const prefetch = usePrefetchTools();
  const search = params.get('q') ?? '';
  const type = KIND_LIST.find(kind => kind === params.get('type'));
  const show = (q: string, kind?: Kind) =>
    showParams('/', new URLSearchParams({ ...(q && { q }), ...(kind && { type: kind }) }));

  return (
    <>
      <search>
        <SearchBox
          search={search}
          onSearch={value => show(value, value ? type : undefined)}
          suggestions={KIND_LIST.map(kind => ({
            key: kind,
            icon: KINDS[kind].icon,
            label: KINDS[kind].title,
            detail: KINDS[kind].intro,
            select: () => router.push(KINDS[kind].path),
          }))}
        />
        {search && (
          <ChipRow className="filters" label="Type">
            <Chip selected={!type} onClick={() => show(search)} onIntent={() => prefetch({ search })}>
              All
            </Chip>
            {KIND_LIST.map(kind => (
              <Chip
                key={kind}
                selected={kind === type}
                icon={KINDS[kind].icon}
                onClick={() => show(search, kind)}
                onIntent={() => prefetch({ search, kind })}
              >
                {KINDS[kind].title}
              </Chip>
            ))}
          </ChipRow>
        )}
      </search>

      {search ? (
        <>
          <h2 className="title-medium mb-3">Results for “{search}”</h2>
          <ToolResults
            query={{ kind: type, search }}
            what="results"
            mixed
            empty={
              <EmptyState title="Nothing matches" text="Try a different word.">
                <button type="button" className="btn btn-tonal state" onClick={() => show('')}>
                  Clear search
                </button>
                <Link href="/suggest" className="btn btn-text state">Suggest what is missing</Link>
              </EmptyState>
            }
          />
        </>
      ) : (
        <div className="shelves">
          <Favorites />
          <NewTools />
          <Categories />
        </div>
      )}
    </>
  );
}

/** What the developer likes most. The page starts with the new entries while there are none. */
function Favorites() {
  const { data } = useInfiniteTools({ favorites: true });
  const tools = data?.pages[0].tools ?? [];
  if (tools.length === 0) return null;

  return (
    <section>
      <div className="shelf-head">
        <div>
          <h2 className="title-large">Developer favorites</h2>
          <p className="text-muted">Picked by the developer of Trove.</p>
        </div>
        <Link href="/favorites" className="btn btn-text state">
          See all<span className="sr-only"> favorites</span>
        </Link>
      </div>
      <ul className="shelf-grid">
        {tools.slice(0, SHELF_SIZE).map(tool => (
          <ToolCard key={tool.id} tool={tool} mixed />
        ))}
      </ul>
    </section>
  );
}

function NewTools() {
  const { data, isPending, refetch } = useNewTools();
  if (data?.tools.length === 0) return null;

  return (
    <section>
      <div className="shelf-head">
        <div>
          <h2 className="title-large">{data && !data.isThisWeek ? 'Recently added' : 'New this week'}</h2>
          <p className="text-muted">The latest apps, MCP servers and skills.</p>
        </div>
      </div>
      {!isPending && !data ? (
        <LoadError what="new entries" onRetry={refetch} />
      ) : (
        <ul className="shelf-grid" aria-busy={isPending}>
          {data ? data.tools.map(tool => <ToolCard key={tool.id} tool={tool} mixed />) : <ToolCardBones count={SHELF_SIZE} />}
        </ul>
      )}
    </section>
  );
}

function Categories() {
  return (
    <section>
      <div className="shelf-head">
        <h2 className="title-large">Browse by category</h2>
      </div>
      <ul className="kind-grid">
        {KIND_LIST.map(kind => (
          <KindCard key={kind} kind={kind} />
        ))}
      </ul>
    </section>
  );
}

/** What a kind is, with links to its largest categories and to all of it. */
function KindCard({ kind }: { kind: Kind }) {
  const { path, title, intro, many, icon } = KINDS[kind];
  const { data: facets } = useFacets(kind);
  const prefetch = usePrefetchTools();
  const router = useRouter();

  return (
    <li className="kind-card">
      <Icon name={icon} className="text-primary" />
      <div>
        <h3 className="title-medium">{title}</h3>
        <p className="text-muted">{intro}</p>
      </div>
      <div className="chips" role="group" aria-label={`Categories of ${many}`}>
        {facets?.categories.slice(0, CATEGORY_LIMIT).map(category => {
          const href = `${path}?${new URLSearchParams({ category })}`;
          const loadAhead = () => {
            router.prefetch(href);
            prefetch({ kind, category });
          };
          return (
            <Link
              key={category}
              href={href}
              // All of them at once would be a lot to load ahead, so each one waits for the pointer or the focus
              prefetch={false}
              className="chip state"
              onPointerEnter={loadAhead}
              onFocus={loadAhead}
            >
              <Icon name={categoryIcon(category)} />
              {categoryLabel(category)}
            </Link>
          );
        })}
      </div>
      <Link href={path} className="btn btn-tonal state">
        See all {many}
      </Link>
    </li>
  );
}
