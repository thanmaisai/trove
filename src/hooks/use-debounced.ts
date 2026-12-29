import { useEffect, useState } from 'react';

const DEBOUNCE_MS = 150;

/** The value once it stops changing for a moment, so typing does not send a request for every letter. */
export function useDebounced(value: string): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}
