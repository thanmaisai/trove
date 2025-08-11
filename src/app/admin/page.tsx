import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { AdminToolForm } from '@/components/admin/admin-tool-form';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  // Get current user from Supabase session on the server
  const cookieStore = cookies();
  const supabase = createServerComponentClient({ cookies: () => cookieStore });
  const { data: { user } } = await supabase.auth.getUser();

  // Only allow the specific admin email
  const ADMIN_EMAIL = 'dev.thanmaisai@gmail.com';

  if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    // Not authorized -> send to home
    redirect('/');
  }

  return (
    <main className="container mx-auto px-4 py-10 max-w-3xl">
      <h1 className="text-3xl font-bold mb-2">Admin • Add AI Tool</h1>
      <p className="text-sm text-muted-foreground mb-4">Signed in as {user?.email}</p>
      <p className="text-muted-foreground mb-6">
        This form is visible only to the admin. Submissions are saved to Supabase.
      </p>
      <AdminToolForm />
    </main>
  );
}

