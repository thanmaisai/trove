'use client';

import { MouseEvent, useState } from 'react';
import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/ui/icon';
import { Chip, ChipRow } from '@/components/ui/chip';
import { InfiniteScrollTrigger } from '@/components/ui/infinite-scroll-trigger';
import { closeModal, Modal } from '@/components/ui/modal';
import { ToolLogo } from '@/components/tool/tool-logo';
import { useSnackbar } from '@/context/snackbar-context';
import { sendAdminRequest, useFavorite } from '@/hooks/use-admin-entry';
import { useCopy } from '@/hooks/use-copy';
import { useDebounced } from '@/hooks/use-debounced';
import { aiRequest } from '@/lib/ai-request';
import { categoryLabel } from '@/lib/categories';
import { kindName, priceLabel } from '@/lib/kinds';
import type { Cursor } from '@/lib/paging';
import type { AdminTool, AdminToolsPage, AdminView } from '@/types';

async function fetchAdminTools(view: AdminView, search: string, after: Cursor | null): Promise<AdminToolsPage> {
  const params = new URLSearchParams({ view, q: search, ...(after && { after: after.value, id: after.id }) });
  const response = await fetch(`/api/admin/ai-tools?${params}`);
  if (!response.ok) throw new Error('Could not load the entries');
  return response.json();
}

function DeleteDialog({ tool, onClose }: { tool: AdminTool; onClose: () => void }) {
  const queryClient = useQueryClient();
  const showSnackbar = useSnackbar();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    setIsDeleting(true);
    setError('');
    try {
      await sendAdminRequest(`/${tool.id}`, 'DELETE');
      await closeModal(currentTarget);
      showSnackbar(`Deleted ${tool.name}`);
      // Refreshes this list and the public pages
      queryClient.invalidateQueries({ queryKey: ['ai-tools'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the entry');
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      className="dialog"
      role="alertdialog"
      aria-labelledby="delete-title"
      aria-describedby="delete-text"
      onClose={onClose}
    >
      <h2 id="delete-title" className="headline-small">Delete {tool.name}?</h2>
      <p id="delete-text" className="text-muted mt-4">
        It disappears from Trove for everyone, including people who saved it. You can&apos;t undo this.
      </p>
      {error && <p className="alert mt-4" role="alert">{error}</p>}
      <div className="flex justify-end gap-2 mt-6">
        <button type="button" className="btn btn-text state" onClick={event => closeModal(event.currentTarget)}>
          Cancel
        </button>
        <button type="button" className="btn btn-text state" onClick={handleDelete} disabled={isDeleting}>
          {isDeleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}

interface RowProps {
  tool: AdminTool;
  onEdit: (tool: AdminTool) => void;
  onDelete: () => void;
}

function Row({ tool, onEdit, onDelete }: RowProps) {
  const { isFavorite, toggleFavorite } = useFavorite(tool);
  const facts = [kindName(tool), categoryLabel(tool.category), priceLabel(tool.pricing)].filter(Boolean);

  return (
    <li className="list-row !gap-1 !px-0">
      <ToolLogo tool={tool} size="small" />
      <div className="ml-3 min-w-0 flex-1">
        <p className="body-large truncate">{tool.name}</p>
        <p className="truncate text-muted">
          {facts.map((fact, index) => (index ? fact.toLowerCase() : fact)).join(', ')}
        </p>
        {tool.update && (
          <p className="flex items-center gap-1.5 text-primary">
            <Icon name="smart_toy" className="!size-4" />
            <span className="truncate">Needs an update{tool.update.note && `: ${tool.update.note}`}</span>
          </p>
        )}
      </div>
      {/* A website is always a favorite */}
      {tool.kind !== 'site' && (
        <button
          type="button"
          className="icon-btn state"
          onClick={toggleFavorite}
          aria-pressed={isFavorite}
          aria-label={`${tool.name} is a favorite`}
        >
          <Icon name={isFavorite ? 'star-fill' : 'star'} />
        </button>
      )}
      {tool.url && (
        <a
          href={tool.url}
          target="_blank"
          rel="noopener noreferrer"
          className="icon-btn state max-sm:hidden"
          aria-label={`Open the ${tool.name} website`}
        >
          <Icon name="open_in_new" />
        </a>
      )}
      <button
        type="button"
        className="icon-btn state"
        // The star can be newer than the loaded entry
        onClick={() => onEdit({ ...tool, is_favorite: isFavorite })}
        aria-label={`Edit ${tool.name}`}
      >
        <Icon name="edit" />
      </button>
      <button type="button" className="icon-btn state" onClick={onDelete} aria-label={`Delete ${tool.name}`}>
        <Icon name="delete" />
      </button>
    </li>
  );
}

const VIEWS = {
  all: { label: 'All', icon: 'apps', empty: 'Nothing here yet. Add the first one.' },
  update: { label: 'Needs an update', icon: 'smart_toy', empty: 'Nothing waits for an update.' },
  favorites: { label: 'Favorites', icon: 'star', empty: 'No favorites yet. Tap the star on an entry.' },
} as const satisfies Record<AdminView, object>;

export function AdminToolsList({ onEdit }: { onEdit: (tool: AdminTool) => void }) {
  const [deleting, setDeleting] = useState<AdminTool | null>(null);
  const [view, setView] = useState<AdminView>('all');
  const [search, setSearch] = useState('');
  const words = useDebounced(search.trim());
  const { copied, copy } = useCopy();
  const list = useInfiniteQuery({
    queryKey: ['ai-tools', 'admin', view, words],
    queryFn: ({ pageParam }) => fetchAdminTools(view, words, pageParam),
    initialPageParam: null as Cursor | null,
    getNextPageParam: lastPage => lastPage.next,
    // The search field stays in place while another list loads
    placeholderData: keepPreviousData,
  });
  const { data, isPending, isPlaceholderData, error, refetch } = list;

  if (isPending) {
    return (
      <div className="grid gap-2" role="status" aria-label="Loading entries">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="bone !h-14 !rounded-xl" />
        ))}
      </div>
    );
  }

  // Keeps showing the last list when only a refresh failed
  if (!data) {
    return (
      <div className="empty" role="alert">
        <h2 className="headline-small">Could not load the entries</h2>
        <p className="text-muted mt-2 mb-6">{error?.message}</p>
        <button type="button" className="btn btn-tonal state" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const shown = data.pages.flatMap(page => page.tools);
  const counts = data.pages[0].counts;

  return (
    <>
      <search className="mb-4 grid gap-4">
        <label className="field max-w-md">
          <input type="search" placeholder=" " value={search} onChange={event => setSearch(event.target.value)} />
          <span>Find an entry</span>
        </label>
        <ChipRow label="Show">
          {(Object.keys(VIEWS) as AdminView[]).map(name => (
            <Chip key={name} selected={view === name} icon={VIEWS[name].icon} onClick={() => setView(name)}>
              {VIEWS[name].label} {counts?.[name].toLocaleString('en')}
            </Chip>
          ))}
        </ChipRow>
      </search>

      {view === 'update' && !isPlaceholderData && shown.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-container py-3 pr-3 pl-5">
          <p className="min-w-60 flex-1">
            Give this request to an AI agent that can reach your database. It names the{' '}
            {shown.length === 1 ? 'entry' : `${shown.length} entries`} shown below.
          </p>
          <button
            type="button"
            className="btn btn-tonal state"
            onClick={() => copy(aiRequest(shown), 'Request')}
          >
            <Icon name={copied ? 'check' : 'content_copy'} />
            Copy request
          </button>
        </div>
      )}

      <p className="sr-only" role="status">{shown.length} {shown.length === 1 ? 'entry' : 'entries'} shown</p>
      {shown.length > 0 ? (
        <ul aria-busy={isPlaceholderData}>
          {shown.map(tool => (
            <Row
              key={tool.id}
              tool={tool}
              onEdit={onEdit}
              onDelete={() => setDeleting(tool)}
            />
          ))}
        </ul>
      ) : isPlaceholderData ? null : (
        <p className="py-14 text-center text-muted">{words ? 'No entry matches.' : VIEWS[view].empty}</p>
      )}
      <InfiniteScrollTrigger
        onTrigger={list.fetchNextPage}
        isLoading={list.isFetchingNextPage || isPlaceholderData}
        hasMore={list.hasNextPage}
        failed={list.isFetchNextPageError}
      />
      {deleting && <DeleteDialog tool={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
