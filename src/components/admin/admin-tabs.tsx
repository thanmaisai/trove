'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useReports } from '@/hooks/use-reports';
import { useSuggestions } from '@/hooks/use-suggestions';

/** Switches between what Trove has, what could join it, and what visitors reported. */
export function AdminTabs() {
  const pathname = usePathname();
  const waiting = useSuggestions().data?.length;
  const reported = useReports().data?.length;
  const tabs = [
    { href: '/admin', label: 'Entries' },
    { href: '/admin/suggestions', label: waiting ? `Suggested (${waiting})` : 'Suggested' },
    { href: '/admin/reports', label: reported ? `Reported (${reported})` : 'Reported' },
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
