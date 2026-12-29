'use client';

import { useKindCounts } from '@/hooks/use-ai-tools';
import { KIND_LIST, KINDS } from '@/lib/kinds';

/** Live counts from the directory. */
export function DirectoryStats() {
  const counts = useKindCounts();

  return (
    <dl className="flex flex-wrap gap-3">
      {KIND_LIST.map(kind => (
        <div key={kind} className="flex flex-col-reverse min-w-36 rounded-2xl bg-container px-5 py-4">
          <dt className="text-muted">{KINDS[kind].many}</dt>
          <dd className="headline-large tabular-nums">{counts?.[kind] ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}
