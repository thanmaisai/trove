'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BrandMark } from '@/components/brand-mark';
import { Icon } from '@/components/icon';
import { useAuth } from '@/context/auth-context';
import { useBookmarks } from '@/context/bookmarks-context';
import { isGoogleConfigured, loadGoogle, renderGoogleButton, type GoogleCredential } from '@/lib/google-identity';
import { safePath } from '@/lib/safe-path';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['class'] });
  return () => observer.disconnect();
}

function GoogleButton({ onSignIn }: { onSignIn: (credential: GoogleCredential) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    () => document.documentElement.classList.contains('dark'),
    () => false
  );

  useEffect(() => {
    let active = true;
    loadGoogle()
      .then(google => {
        if (!active || !ref.current) return;
        renderGoogleButton(google, ref.current, { isDark, onSignIn });
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('failed');
      });
    return () => { active = false; };
  }, [isDark, onSignIn, attempt]);

  if (status === 'failed') {
    return (
      <div className="alert flex items-center gap-2" role="alert">
        <span className="flex-1">Google sign-in did not load. An ad blocker can cause this.</span>
        <button
          type="button"
          className="btn btn-text state !text-inherit"
          onClick={() => {
            setStatus('loading');
            setAttempt(count => count + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }
  return <div ref={ref} className="google-btn" data-loading={status === 'loading'} />;
}

/** The Google button with its progress and errors. The session itself arrives through useAuth. */
function SignInForm() {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = useCallback(async ({ token, nonce }: GoogleCredential) => {
    setIsSigningIn(true);
    setError('');
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce });
    if (!error) return;
    console.warn('Sign-in failed:', error.message);
    setError('Could not sign you in. Please try again.');
    setIsSigningIn(false);
  }, []);

  if (!isSupabaseAvailable || !isGoogleConfigured) {
    return <p className="alert" role="alert">Google sign-in is not set up yet.</p>;
  }

  return (
    <div className="grid gap-4">
      {error && <p className="alert" role="alert">{error}</p>}
      {isSigningIn && (
        <div className="grid h-11 content-center gap-3 text-center" role="status">
          Signing you in…
          <div className="progress" />
        </div>
      )}
      {/* Stays in place while signing in, so that it is ready again after an error */}
      <div hidden={isSigningIn}>
        <GoogleButton onSignIn={handleSignIn} />
      </div>
    </div>
  );
}

function Pitch() {
  const count = useBookmarks().bookmarkedTools.length;
  if (count === 0) return <>Keep your saved tools on every device.</>;
  return <>Your {count === 1 ? 'saved tool comes' : `${count} saved tools come`} with you, on every device.</>;
}

function Terms() {
  return (
    <p className="text-muted">
      By continuing, you agree to the <Link href="/terms" className="link">Terms of service</Link> and{' '}
      <Link href="/privacy" className="link">Privacy policy</Link>.
    </p>
  );
}

/** Sign-in on top of the current page. Shows while useAuth().isSignInOpen is true. */
export function SignInDialog() {
  const { isSignInOpen } = useAuth();
  return isSignInOpen ? <OpenSignInDialog /> : null;
}

function OpenSignInDialog() {
  const { closeSignIn } = useAuth();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog !p-0"
      aria-labelledby="sign-in-title"
      onCancel={event => {
        event.preventDefault();
        closeSignIn();
      }}
      onClick={event => {
        // The content fills the dialog, so a click on the dialog itself is on the backdrop
        const isBackdrop = event.target === ref.current;
        const isLink = (event.target as Element).closest('a');
        if (isBackdrop || isLink) closeSignIn();
      }}
    >
      <div className="relative grid gap-6 p-6 text-center">
        <button type="button" className="icon-btn state !absolute top-3 right-3" onClick={closeSignIn} aria-label="Close">
          <Icon name="close" />
        </button>
        <div>
          <BrandMark className="mx-auto mt-4 mb-4 !size-14" />
          <h2 id="sign-in-title" className="headline-small">Sign in to Trove</h2>
          <p className="mt-2 text-muted"><Pitch /></p>
        </div>
        <SignInForm />
        <Terms />
      </div>
    </dialog>
  );
}

/** Content of the sign-in page, which protected pages send visitors to. */
export function SignInPage() {
  const { user } = useAuth();
  const router = useRouter();
  const next = safePath(useSearchParams().get('next'));

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  return (
    <div className="sign-in-card">
      <div>
        <BrandMark className="mb-6" />
        <h1 className="headline-large">Sign in</h1>
        <p className="body-large mt-3"><Pitch /></p>
      </div>
      <div className="grid content-end gap-5">
        <SignInForm />
        <Terms />
      </div>
    </div>
  );
}
