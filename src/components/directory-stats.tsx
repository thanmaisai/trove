'use client';

import { useCategories, useToolTotal } from '@/hooks/use-ai-tools';

/** Live counts from the directory. */
export function DirectoryStats() {
  const tools = useToolTotal();
  const { data: categories } = useCategories();

  return (
    <dl className="flex flex-wrap gap-3">
      {[
        { label: 'tools', value: tools },
        { label: 'categories', value: categories?.length },
      ].map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse min-w-36 rounded-2xl bg-container px-5 py-4">
          <dt className="text-muted">{label}</dt>
          <dd className="headline-large tabular-nums">{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}
