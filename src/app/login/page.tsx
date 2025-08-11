'use client';

import { useState, useEffect, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';
import { LogIn } from 'lucide-react';

export const dynamic = 'force-dynamic';

function LoginContent() {
  const params = useSearchParams();
  const next = params.get('next') || '/';
  // If already logged in, skip Google and go home/admin quickly
  useEffect(() => {
    let active = true;
    (async () => {
      if (!isSupabaseAvailable) return;
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;
      if (session?.user) {
        // After login, always land on home. Admin can use header link to access /admin.
        window.location.replace('/');
      }
    })();
    return () => { active = false; };
  }, []);
  const [loading, setLoading] = useState(false);
  const triggered = useRef(false);

  const handleGoogleSignIn = async () => {
    if (!isSupabaseAvailable) return;
    setLoading(true);
    try {
      const callback = new URL('/auth/callback', window.location.origin);
      if (next?.startsWith('/')) {
        callback.searchParams.set('next', next);
      }
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callback.toString(),
        },
      });
    } finally {
      setLoading(false);
    }
  };

  // Auto-redirect to Google immediately when this page loads
  useEffect(() => {
    if (!triggered.current) {
      triggered.current = true;
      void handleGoogleSignIn();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="container mx-auto px-4 py-20 max-w-md">
      <div className="glass-card p-8 rounded-2xl shadow-lg">
        <h1 className="text-2xl font-bold mb-2">Sign in</h1>
        <p className="text-muted-foreground mb-6">Use your Google account to continue.</p>

        {!isSupabaseAvailable && (
          <div className="mb-4 text-sm text-red-600 dark:text-red-400">
            Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
          </div>
        )}

        <button
          onClick={handleGoogleSignIn}
          disabled={!isSupabaseAvailable || loading}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
        >
          <LogIn className="h-4 w-4" />
          {loading ? 'Redirecting…' : 'Continue with Google'}
        </button>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="container mx-auto px-4 py-20 max-w-md">Loading…</div>}>
      <LoginContent />
    </Suspense>
  );
}

