'use client';

import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';

interface SnackbarAction {
  label: string;
  onClick: () => void;
}

type ShowSnackbar = (message: string, action?: SnackbarAction) => void;

const SnackbarContext = createContext<ShowSnackbar | undefined>(undefined);

const VISIBLE_MS = 5000;

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [snack, setSnack] = useState<{ message: string; action?: SnackbarAction } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const show = useCallback<ShowSnackbar>((message, action) => setSnack({ message, action }), []);

  useEffect(() => {
    const element = ref.current;
    if (!snack || !element) return;
    // A popover shows above an open bottom sheet, which also sits in the top layer
    element.showPopover();
    const timer = setTimeout(() => setSnack(null), VISIBLE_MS);
    return () => {
      clearTimeout(timer);
      element.hidePopover();
    };
  }, [snack]);

  return (
    <SnackbarContext.Provider value={show}>
      {children}
      <div ref={ref} popover="manual" role="status" className="snackbar">
        <span className="flex-1">{snack?.message}</span>
        {snack?.action && (
          <button
            type="button"
            className="btn btn-text state"
            onClick={() => {
              snack.action?.onClick();
              setSnack(null);
            }}
          >
            {snack.action.label}
          </button>
        )}
      </div>
    </SnackbarContext.Provider>
  );
}

export function useSnackbar(): ShowSnackbar {
  const show = useContext(SnackbarContext);
  if (!show) throw new Error('useSnackbar must be used within a SnackbarProvider');
  return show;
}
