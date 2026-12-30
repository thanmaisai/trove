import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';

/** One line of a .facts list. */
export function Fact({ icon, muted = false, children }: { icon: IconName; muted?: boolean; children: ReactNode }) {
  return (
    <li>
      <Icon name={icon} />
      <span className={muted ? 'text-muted' : undefined}>{children}</span>
    </li>
  );
}

export function OfficialLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link">
      {children}
    </a>
  );
}

/** A day in words, for example "30 December 2026". The same for everybody, so server and browser agree. */
export function Day({ date }: { date: string }) {
  return (
    <time dateTime={date}>
      {new Date(date).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' })}
    </time>
  );
}
