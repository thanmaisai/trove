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
  // Read out by screen readers in browsers without ariaNotify
  const [announcement, setAnnouncement] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback<ShowSnackbar>((message, action) => {
    // An open dialog blocks everything outside it, so a button here could not be pressed
    const isBlocked = document.querySelector('dialog:modal') !== null;
    setSnack({ message, action: isBlocked ? undefined : action });
    const page = document as Document & { ariaNotify?: (text: string) => void };
    if (page.ariaNotify) page.ariaNotify(message);
    // The same message twice in a row needs a difference to be read out again
    else setAnnouncement(last => (last === message ? `${message}\u00A0` : message));
  }, []);

  // The text stays in place while the snackbar fades out
  const hide = () => ref.current?.hidePopover();
  const pause = () => clearTimeout(timer.current);
  const resume = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(hide, VISIBLE_MS);
  };

  useEffect(() => {
    const element = ref.current;
    if (!snack || !element) return;
    // A popover shows above an open bottom sheet, which also sits in the top layer
    element.showPopover();
    timer.current = setTimeout(() => element.hidePopover(), VISIBLE_MS);
    return () => {
      clearTimeout(timer.current);
      element.hidePopover();
    };
  }, [snack]);

  return (
    <SnackbarContext.Provider value={show}>
      {children}
      <div role="status" className="sr-only">{announcement}</div>
      <div
        ref={ref}
        popover="manual"
        className="overlay snackbar"
        // Nobody should lose the button while reaching for it
        onPointerEnter={pause}
        onPointerLeave={resume}
        onFocus={pause}
        onBlur={resume}
      >
        <span className="flex-1">{snack?.message}</span>
        {snack?.action && (
          <button
            type="button"
            className="btn btn-text state"
            onClick={() => {
              hide();
              snack.action?.onClick();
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
