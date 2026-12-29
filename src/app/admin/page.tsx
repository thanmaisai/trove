import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAccess } from '@/lib/supabase-server';
import { AdminDashboard } from '@/components/admin/admin-dashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Manage tools' };

export default async function AdminPage() {
  const access = await getAccess();
  if (access.level === 'anonymous') redirect('/login?next=/admin');
  if (access.level !== 'admin') redirect('/');

  return <AdminDashboard />;
}
