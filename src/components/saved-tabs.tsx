'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/bookmarks', label: 'Saved by you' },
  { href: '/favorites', label: 'Developer favorites' },
];

/** Switches between what the visitor saved and what the developer recommends. */
export function SavedTabs() {
  const pathname = usePathname();
  return (
    <nav className="tabs mb-6 max-w-md" aria-label="Saved">
      {TABS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className="tab state grid place-items-center"
          aria-current={pathname === href ? 'page' : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
