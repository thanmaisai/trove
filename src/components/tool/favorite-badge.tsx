import type { ReactNode } from 'react';
import { ShapeIcon } from '@/components/ui/shape-icon';

/** Puts a small star badge on the corner of a logo when the developer of Trove picked the entry. */
export function FavoriteBadge({ show, children }: { show?: boolean; children: ReactNode }) {
  return (
    <span className="favorite-badge">
      {children}
      {show && <ShapeIcon icon="star-fill" shape="sun" />}
    </span>
  );
}
