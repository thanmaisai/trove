import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const next = requestUrl.searchParams.get('next');

  // Pass the cookies utility directly to the Supabase helper (recommended)
  const supabase = createRouteHandlerClient({ cookies });

  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
  }

  // After session exchange, upsert profile with role
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const role = (user.email || '').toLowerCase() === 'dev.thanmaisai@gmail.com' ? 'admin' : 'user';
      await supabase
        .from('profiles')
        .upsert({ id: user.id, email: user.email || '', role })
        .select()
        .single();
      // Note: You can also manage admin role manually in DB by updating profiles.role
    }
  } catch {
    // ignore profile upsert errors to avoid blocking auth
  }

  // Safely allow relative redirect to a path under the same origin
  const safeNext = next?.startsWith('/') ? next : '/';

  // URL to redirect to after sign in process completes
  return NextResponse.redirect(new URL(safeNext, requestUrl.origin));
}
