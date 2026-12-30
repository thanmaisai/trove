'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/ui/icon';
import { Sheet } from '@/components/ui/sheet';
import { useSnackbar } from '@/context/snackbar-context';
import type { AdminTool, Kind } from '@/types';
import { AdminTabs } from './admin-tabs';
import { AdminToolForm } from './admin-tool-form';
import { AdminToolsList } from './admin-tools-list';

/** `add` opens an empty form of that type right away. */
export function AdminDashboard({ add }: { add?: Kind }) {
  // The entry being edited, 'new' for an empty form, or null when the form is closed
  const [editing, setEditing] = useState<AdminTool | 'new' | null>(add ? 'new' : null);
  const queryClient = useQueryClient();
  const showSnackbar = useSnackbar();
  const tool = editing === 'new' ? null : editing;

  const handleSaved = (name: string) => {
    setEditing(null);
    showSnackbar(tool ? `Updated ${name}` : `Added ${name}`);
    // Refreshes this list and the public pages
    queryClient.invalidateQueries({ queryKey: ['ai-tools'] });
  };

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="headline-large">Manage Trove</h1>
        <button type="button" className="fab state" onClick={() => setEditing('new')}>
          <Icon name="add" />
          Add entry
        </button>
      </div>

      <AdminTabs />
      <AdminToolsList onEdit={setEditing} />

      {editing && (
        <Sheet title={tool ? 'Edit entry' : 'Add entry'} onClose={() => setEditing(null)}>
          {/* The key starts a fresh form when another entry is picked */}
          <AdminToolForm key={tool?.id ?? 'new'} tool={tool} startKind={add} onSaved={handleSaved} />
        </Sheet>
      )}
    </div>
  );
}
