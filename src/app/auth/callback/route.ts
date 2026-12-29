import { NextRequest, NextResponse } from 'next/server';
import { createUserClient } from '@/lib/supabase-server';
import { hasSupabasePublic } from '@/lib/env';
import { safePath } from '@/lib/safe-path';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = safePath(searchParams.get('next'));

  if (code && hasSupabasePublic) {
    const supabase = await createUserClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  const loginUrl = new URL('/login', origin);
  loginUrl.searchParams.set('error', 'signin');
  loginUrl.searchParams.set('next', next);
  return NextResponse.redirect(loginUrl);
}
