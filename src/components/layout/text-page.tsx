import { ReactNode } from 'react';

export function TextPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="page">
      <article className="max-w-2xl">
        <h1 className="headline-large mb-6">{title}</h1>
        <div className="body-large grid gap-3 text-muted [&_h2]:mt-5 [&_h2]:text-[22px] [&_h2]:leading-7 [&_h2]:text-[var(--on-surface)]">
          {children}
        </div>
      </article>
    </div>
  );
}
