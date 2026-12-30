import type { ReactNode } from 'react';
import { BrandMark } from '@/components/ui/brand-mark';

interface EmptyStateProps {
  title: string;
  text: string;
  /** Set for errors, so screen readers hear about them at once. */
  role?: 'alert';
  /** The button that leads on. */
  children: ReactNode;
}

export function EmptyState({ title, text, role, children }: EmptyStateProps) {
  return (
    <div className="empty" role={role}>
      <BrandMark />
      <h2 className="headline-small">{title}</h2>
      <p className="mt-2 mb-6 text-muted">{text}</p>
      {children}
    </div>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <EmptyState role="alert" title={`Could not load ${what}`} text="Check your connection, then try again.">
      <button type="button" className="btn btn-tonal state" onClick={onRetry}>
        Try again
      </button>
    </EmptyState>
  );
}
