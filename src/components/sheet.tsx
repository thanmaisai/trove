'use client';

import { ReactNode, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/icon';

// Matches the .sheet-slot media query in globals.css
const SIDE_SHEET_QUERY = '(min-width: 960px)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(SIDE_SHEET_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Details or a form: a side panel on wide screens, a modal bottom sheet on small ones. Render it only while open. */
export function Sheet({ title, onClose, children }: SheetProps) {
  const isWide = useSyncExternalStore(subscribe, () => window.matchMedia(SIDE_SHEET_QUERY).matches, () => null);
  if (isWide === null) return null;

  const content = (
    <>
      <header className="-mr-3 mb-3 flex items-center justify-between">
        <h2 className="title-large">{title}</h2>
        <button type="button" className="icon-btn state" onClick={onClose} aria-label="Close" autoFocus>
          <Icon name="close" />
        </button>
      </header>
      {children}
    </>
  );

  return isWide ? (
    <SideSheet title={title} onClose={onClose}>{content}</SideSheet>
  ) : (
    <BottomSheet title={title} onClose={onClose}>{content}</BottomSheet>
  );
}

function SideSheet({ title, onClose, children }: SheetProps) {
  const slot = document.getElementById('sheet-slot');
  if (!slot) return null;
  return createPortal(
    <aside className="sheet-side" aria-label={title} onKeyDown={event => event.key === 'Escape' && onClose()}>
      {children}
    </aside>,
    slot
  );
}

function BottomSheet({ title, onClose, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet-bottom"
      aria-label={title}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      // The dialog itself is only the target when the tap lands on the backdrop or its padding
      onClick={event => {
        if (event.target !== ref.current) return;
        if (event.clientY < ref.current.getBoundingClientRect().top) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
