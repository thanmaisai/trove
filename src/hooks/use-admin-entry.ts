import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from '@/context/snackbar-context';
import type { AITool } from '@/types';

/** Sends a change to the admin API. Throws the reason when it was refused. */
export async function sendAdminRequest(path: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: object) {
  const response = await fetch(`/api/admin/ai-tools${path}`, {
    method,
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (response.ok) return;
  const info = await response.json().catch(() => ({}));
  throw new Error(info.error || `Request failed (${response.status})`);
}

/** Marks an entry as one of the developer's favorites. Only works for the admin. */
export function useFavorite(tool: AITool) {
  const queryClient = useQueryClient();
  const showSnackbar = useSnackbar();
  const stored = !!tool.is_favorite;
  const [isFavorite, setIsFavorite] = useState(stored);
  const [lastStored, setLastStored] = useState(stored);
  // The list loaded again, after a change here or in the form
  if (stored !== lastStored) {
    setLastStored(stored);
    setIsFavorite(stored);
  }

  const toggleFavorite = async () => {
    const next = !isFavorite;
    setIsFavorite(next);
    try {
      await sendAdminRequest(`/${tool.id}`, 'PATCH', { is_favorite: next });
      showSnackbar(next ? `${tool.name} is now a favorite` : `${tool.name} is no longer a favorite`);
      queryClient.invalidateQueries({ queryKey: ['ai-tools'] });
    } catch {
      setIsFavorite(!next);
      showSnackbar(`Could not change ${tool.name}`);
    }
  };

  return { isFavorite, toggleFavorite };
}
