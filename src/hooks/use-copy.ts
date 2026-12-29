import { useEffect, useRef, useState } from 'react';
import { useSnackbar } from '@/context/snackbar-context';

const COPIED_MS = 2000;

/** Copies text and says in the snackbar whether that worked. `copied` stays true for a moment, to show a check mark. */
export function useCopy() {
  const showSnackbar = useSnackbar();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (text: string, name: string) => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), COPIED_MS);
      showSnackbar(`${name} copied`);
    } catch {
      // No permission, or a page without https
      setCopied(false);
      showSnackbar('Could not copy. Select the text and copy it yourself.');
    }
  };

  return { copied, copy };
}
