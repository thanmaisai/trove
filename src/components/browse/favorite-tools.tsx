'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Chip, ChipRow } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { ToolResults } from '@/components/browse/tool-results';
import { useAuth } from '@/context/auth-context';
import { useFavoriteKinds } from '@/hooks/use-ai-tools';
import { KINDS } from '@/lib/kinds';
import type { Kind } from '@/types';

/** What the developer likes: entries of the directory with a star, and websites that show only here. */
export function FavoriteTools() {
  const { isAdmin } = useAuth();
  const kinds = useFavoriteKinds();
  const [chosenKind, setChosenKind] = useState<Kind>();
  const kind = chosenKind && kinds.includes(chosenKind) ? chosenKind : undefined;

  const addButton = isAdmin && (
    <Link href="/admin?add=site" className="btn btn-tonal state">
      <Icon name="add" />
      Add a website
    </Link>
  );

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="body-large text-muted">
          Picked by <Link href="/about#developer" className="link">the developer of Trove</Link>, and the same for
          everyone.
        </p>
        {kinds.length > 0 && addButton}
      </div>
      {kinds.length > 1 && (
        <ChipRow className="filters !mb-5 !justify-start" label="Type">
          <Chip selected={!kind} onClick={() => setChosenKind(undefined)}>
            All
          </Chip>
          {kinds.map(name => (
            <Chip key={name} selected={name === kind} icon={KINDS[name].icon} onClick={() => setChosenKind(name)}>
              {KINDS[name].title}
            </Chip>
          ))}
        </ChipRow>
      )}
      <ToolResults
        query={{ favorites: true, kind }}
        what="favorites"
        mixed
        empty={
          <EmptyState title="No favorites yet" text="The first ones will show up here.">
            {addButton || (
              <Link href="/" className="btn btn-filled state">
                Browse Trove
              </Link>
            )}
          </EmptyState>
        }
      />
    </>
  );
}
