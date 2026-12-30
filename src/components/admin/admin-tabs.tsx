'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSuggestions } from '@/hooks/use-suggestions';

/** Switches between what Trove has and what the weekly job suggests. */
export function AdminTabs() {
  const pathname = usePathname();
  const waiting = useSuggestions().data?.length;
  const tabs = [
    { href: '/admin', label: 'Entries' },
    { href: '/admin/suggestions', label: waiting ? `Suggested (${waiting})` : 'Suggested' },
  ];

  return (
    <nav className="tabs mb-6 max-w-md" aria-label="Manage">
      {tabs.map(({ href, label }) => (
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
