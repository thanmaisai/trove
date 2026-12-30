import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAccess } from '@/lib/supabase-server';
import { AdminTabs } from '@/components/admin/admin-tabs';
import { ReportsList } from '@/components/admin/reports-list';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Reported problems' };

export default async function ReportsPage() {
  const access = await getAccess();
  if (access.level === 'anonymous') redirect('/login?next=/admin/reports');
  if (access.level !== 'admin') redirect('/');

  return (
    <div className="page">
      <h1 className="headline-large mb-6">Manage Trove</h1>
      <AdminTabs />
      <ReportsList />
    </div>
  );
}
