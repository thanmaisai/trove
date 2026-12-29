import { useBookmarks } from '@/context/bookmarks-context';
import { useSnackbar } from '@/context/snackbar-context';
import type { AITool } from '@/types';

/** Saved state of a tool, and a toggle that confirms with a snackbar. */
export function useSaveTool(tool: AITool) {
  const { isBookmarked, setBookmarked } = useBookmarks();
  const showSnackbar = useSnackbar();
  const saved = isBookmarked(tool.id);

  const change = async (save: boolean, undoable: boolean) => {
    if (!(await setBookmarked(tool.id, save))) {
      showSnackbar(`Could not ${save ? 'save' : 'remove'} ${tool.name}`);
    } else if (undoable) {
      showSnackbar(`${save ? 'Saved' : 'Removed'} ${tool.name}`, {
        label: 'Undo',
        onClick: () => change(!save, false),
      });
    }
  };

  return { saved, toggleSaved: () => change(!saved, true) };
}
