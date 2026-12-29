'use client';

import { MouseEvent, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/icon';
import { closeModal, Modal } from '@/components/modal';
import { ToolLogo } from '@/components/tool-logo';
import { useSnackbar } from '@/context/snackbar-context';
import { categoryLabel } from '@/lib/categories';
import { kindName, priceLabel } from '@/lib/kinds';
import type { AITool } from '@/types';

async function fetchAdminTools(): Promise<AITool[]> {
  const response = await fetch('/api/admin/ai-tools');
  if (!response.ok) throw new Error('Could not load the entries');
  return (await response.json()).tools;
}

async function deleteTool(id: string): Promise<void> {
  const response = await fetch(`/api/admin/ai-tools/${id}`, { method: 'DELETE' });
  if (response.ok) return;
  const info = await response.json().catch(() => ({}));
  throw new Error(info.error || 'Could not delete the entry');
}

function DeleteDialog({ tool, onClose }: { tool: AITool; onClose: () => void }) {
  const queryClient = useQueryClient();
  const showSnackbar = useSnackbar();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    setIsDeleting(true);
    setError('');
    try {
      await deleteTool(tool.id);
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

export function AdminToolsList({ onEdit }: { onEdit: (tool: AITool) => void }) {
  const { data: tools, isPending, error, refetch } = useQuery({
    queryKey: ['ai-tools', 'admin'],
    queryFn: fetchAdminTools,
  });
  const [deleting, setDeleting] = useState<AITool | null>(null);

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
  if (!tools) {
    return (
      <div className="empty" role="alert">
        <h2 className="headline-small">Could not load the entries</h2>
        <p className="text-muted mt-2 mb-6">{error.message}</p>
        <button type="button" className="btn btn-tonal state" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  if (tools.length === 0) {
    return <p className="text-muted text-center py-14">Nothing here yet. Add the first one.</p>;
  }

  return (
    <>
      <ul>
        {tools.map(tool => (
          <li key={tool.id} className="list-row !px-0 !gap-1">
            <ToolLogo tool={tool} size="small" />
            <div className="flex-1 min-w-0 ml-3">
              <p className="body-large truncate">{tool.name}</p>
              <p className="text-muted truncate">
                {kindName(tool)}, {categoryLabel(tool.category).toLowerCase()}
                {tool.pricing && `, ${priceLabel(tool.pricing).toLowerCase()}`}
              </p>
            </div>
            {tool.url && (
              <a
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="icon-btn state"
                aria-label={`Open the ${tool.name} website`}
              >
                <Icon name="open_in_new" />
              </a>
            )}
            <button type="button" className="icon-btn state" onClick={() => onEdit(tool)} aria-label={`Edit ${tool.name}`}>
              <Icon name="edit" />
            </button>
            <button
              type="button"
              className="icon-btn state"
              onClick={() => setDeleting(tool)}
              aria-label={`Delete ${tool.name}`}
            >
              <Icon name="delete" />
            </button>
          </li>
        ))}
      </ul>
      {deleting && <DeleteDialog tool={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}
