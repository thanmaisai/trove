'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { env } from '@/lib/env';
import { safePath } from '@/lib/safe-path';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';

/** Supabase shows a raw JSON page when the provider is off, so check before leaving the site. */
async function isGoogleEnabled(): Promise<boolean> {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  });
  if (!response.ok) throw new Error('Could not read the sign-in settings');
  return (await response.json()).external.google;
}

export function GoogleButton({ loading = false, ...props }: { loading?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className="google-btn state" {...props}>
      <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      {loading ? 'Opening Google…' : 'Continue with Google'}
    </button>
  );
}

export function SignIn() {
  const params = useSearchParams();
  const next = safePath(params.get('next'));
  const [error, setError] = useState(params.has('error') ? 'Sign-in did not finish. Please try again.' : '');
  const [loading, setLoading] = useState(false);

  // Check if already logged in and redirect
  useEffect(() => {
    let active = true;
    (async () => {
      if (!isSupabaseAvailable) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;
      if (session?.user) {
        window.location.replace(next);
      }
    })();
    return () => { active = false; };
  }, [next]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      if (!(await isGoogleEnabled())) {
        setError('Google sign-in is not set up yet.');
        return;
      }
      const callback = new URL('/auth/callback', window.location.origin);
      callback.searchParams.set('next', next);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callback.toString(),
        },
      });
      if (error) throw error;
    } catch {
      setError('Could not reach the sign-in service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const message = isSupabaseAvailable
    ? error
    : 'Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.';

  return (
    <>
      {message && <p className="alert" role="alert">{message}</p>}
      <GoogleButton loading={loading} disabled={!isSupabaseAvailable || loading} onClick={handleGoogleSignIn} />
    </>
  );
}
