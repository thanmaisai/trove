import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAccess } from '@/lib/supabase-server';
import { AdminTabs } from '@/components/admin/admin-tabs';
import { SuggestionsList } from '@/components/admin/suggestions-list';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Suggested entries' };

export default async function SuggestionsPage() {
  const access = await getAccess();
  if (access.level === 'anonymous') redirect('/login?next=/admin/suggestions');
  if (access.level !== 'admin') redirect('/');

  return (
    <div className="page">
      <h1 className="headline-large mb-6">Manage Trove</h1>
      <AdminTabs />
      <SuggestionsList />
    </div>
  );
}
