import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ALL_KINDS } from '@/lib/kinds';
import { getAccess } from '@/lib/supabase-server';
import { AdminDashboard } from '@/components/admin/admin-dashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Manage Trove' };

export default async function AdminPage({ searchParams }: PageProps<'/admin'>) {
  const access = await getAccess();
  if (access.level === 'anonymous') redirect('/login?next=/admin');
  if (access.level !== 'admin') redirect('/');

  // A link can open the form, for example /admin?add=site
  const { add } = await searchParams;
  return <AdminDashboard add={ALL_KINDS.find(kind => kind === add)} />;
}
