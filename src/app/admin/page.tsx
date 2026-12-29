import { redirect } from 'next/navigation';
import { getAccess } from '@/lib/supabase-server';
import { AdminDashboard } from '@/components/admin/admin-dashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const access = await getAccess();
  if (access.level === 'anonymous') redirect('/login?next=/admin');
  if (access.level !== 'admin') redirect('/');

  return (
    <main className="container mx-auto px-4 py-10 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Admin • AI Tools Management</h1>
        <p className="text-sm text-muted-foreground mb-2">Signed in as {access.user.email}</p>
        <p className="text-muted-foreground">
          Manage AI tools in the database. Add, edit, or delete tools from this admin panel.
        </p>
      </div>
      <AdminDashboard />
    </main>
  );
}
