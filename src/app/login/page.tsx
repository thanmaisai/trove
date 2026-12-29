'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';
import { LogIn, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { safePath } from '@/lib/safe-path';
import { env } from '@/lib/env';
import { motion } from 'framer-motion';

/** Supabase shows a raw JSON page when the provider is off, so check before leaving the site. */
async function isGoogleEnabled(): Promise<boolean> {
  const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  });
  if (!response.ok) throw new Error('Could not read the sign-in settings');
  return (await response.json()).external.google;
}

function LoginContent() {
  const params = useSearchParams();
  const next = safePath(params.get('next'));
  const [error, setError] = useState(params.has('error') ? 'Sign-in did not finish. Please try again.' : '');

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

  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    if (!isSupabaseAvailable) return;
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

  return (
    <main className="min-h-screen flex items-center justify-center relative">
      {/* Subtle background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5"></div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-md mx-auto">
          {/* Logo and Brand */}
          <motion.div
            className="text-center mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <motion.div
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-primary mb-4 shadow-lg"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Sparkles className="h-8 w-8 text-white" />
            </motion.div>
            <h1 className="text-3xl font-bold gradient-text mb-2">
              Welcome Back
            </h1>
            <p className="text-muted-foreground">
              Sign in to access your AI tools collection
            </p>
          </motion.div>

          {/* Main Login Card */}
          <motion.div
            className="glass-card p-8 rounded-2xl shadow-lg border border-border/20"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            whileHover={{ y: -2 }}
          >
            {!isSupabaseAvailable && (
              <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
                <p className="text-sm">
                  Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
                </p>
              </div>
            )}

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* Google Sign In Button */}
            <motion.button
              onClick={handleGoogleSignIn}
              disabled={!isSupabaseAvailable || loading}
              className="w-full group relative overflow-hidden"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="absolute inset-0 bg-gradient-primary rounded-xl"></div>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>

              <div className="relative flex items-center justify-center gap-3 px-6 py-4 rounded-xl text-white font-medium disabled:opacity-60">
                {loading ? (
                  <>
                    <motion.div
                      className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-5 w-5" />
                    <span>Continue with Google</span>
                  </>
                )}
              </div>
            </motion.button>

            {/* Trust indicators */}
            <div className="mt-6 pt-6 border-t border-border/20">
              <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
                <span>🔒 Secure</span>
                <span>•</span>
                <span>⚡ Fast</span>
                <span>•</span>
                <span>🛡️ Private</span>
              </div>
            </div>
          </motion.div>

          {/* Footer */}
          <motion.div
            className="mt-6 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <p className="text-sm text-muted-foreground">
              By signing in, you agree to our{' '}
              <Link href="/terms" className="text-primary hover:text-primary-hover">Terms</Link>
              {' '}and{' '}
              <Link href="/privacy" className="text-primary hover:text-primary-hover">Privacy Policy</Link>
            </p>
          </motion.div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card p-8 rounded-2xl shadow-lg">
          <div className="flex items-center gap-3">
            <motion.div
              className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <span className="text-muted-foreground">Loading...</span>
          </div>
        </div>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}

