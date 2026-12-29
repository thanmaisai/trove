import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { AdminDashboard } from '@/components/admin/admin-dashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  // Get current user from Supabase session on the server
  const cookieStore = cookies();
  const supabase = createServerComponentClient({ cookies: () => cookieStore });
  const { data: { user } } = await supabase.auth.getUser();

  console.log('Admin page - User:', user?.email);

  // Check if user is authenticated
  if (!user) {
    console.log('Admin page - No user, redirecting to login');
    redirect('/login?next=/admin');
  }

  // Check if user has admin role in profiles table
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  console.log('Admin page - Profile:', profile);
  console.log('Admin page - Profile error:', profileError);

  // Also check by email as fallback
  const isAdminByEmail = user.email?.toLowerCase() === 'dev.thanmaisai@gmail.com';
  console.log('Admin page - Is admin by email:', isAdminByEmail);

  if (!profile || (profile.role !== 'admin' && !isAdminByEmail)) {
    console.log('Admin page - Not admin, redirecting to home');
    redirect('/');
  }

  return (
    <main className="container mx-auto px-4 py-10 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Admin • AI Tools Management</h1>
        <p className="text-sm text-muted-foreground mb-2">Signed in as {user?.email}</p>
        <p className="text-muted-foreground">
          Manage AI tools in the database. Add, edit, or delete tools from this admin panel.
        </p>
      </div>
      <AdminDashboard />
    </main>
  );
}

