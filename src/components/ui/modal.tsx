'use client';

import { ComponentProps, PointerEvent, useEffect, useRef } from 'react';

// Browsers pause motion in a window that is not visible, and the dialog must still close there
const LONGEST_EXIT_MS = 500;

/** Closes the dialog around an element once its exit motion has finished. */
export async function closeModal(inside: Element) {
  const dialog = inside.closest('dialog');
  if (!dialog?.open || 'closing' in dialog.dataset) return;
  dialog.dataset.closing = '';
  await Promise.race([
    Promise.allSettled(dialog.getAnimations().map(animation => animation.finished)),
    new Promise(resolve => setTimeout(resolve, LONGEST_EXIT_MS)),
  ]);
  dialog.close();
}

function isOutside(event: PointerEvent<HTMLDialogElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
  );
}

interface ModalProps extends Omit<ComponentProps<'dialog'>, 'ref' | 'onClose' | 'onCancel'> {
  /** Runs after the dialog has closed. Stop rendering it then. */
  onClose: () => void;
  /** Also closes on a click outside. Leave it out for a decision that must not be lost by accident. */
  lightDismiss?: boolean;
}

/** A native dialog that blocks the page. Render it only while open. */
export function Modal({ onClose, lightDismiss = false, className = '', ...props }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // Safari has no closedby yet
  const needsFallback = () => lightDismiss && !('closedBy' in HTMLDialogElement.prototype);

  return (
    <dialog
      ref={ref}
      className={`overlay ${className}`}
      {...{ closedby: lightDismiss ? 'any' : 'closerequest' }}
      onCancel={event => {
        event.preventDefault();
        closeModal(event.currentTarget);
      }}
      onClose={event => {
        // React runs effects twice in development, which closes and reopens the dialog
        if (!event.currentTarget.open) onClose();
      }}
      onPointerDown={event => {
        pressedOutside.current = needsFallback() && isOutside(event);
      }}
      // Both ends must be outside, so that selecting text past the edge does not close the dialog
      onPointerUp={event => {
        if (pressedOutside.current && isOutside(event)) closeModal(event.currentTarget);
      }}
      {...props}
    />
  );
}
