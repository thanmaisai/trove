'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { Icon } from '@/components/ui/icon';
import { getProfile, useAuth } from '@/context/auth-context';
import { useBookmarks } from '@/context/bookmarks-context';
import { useSnackbar } from '@/context/snackbar-context';
import { isGoogleConfigured, loadGoogle } from '@/lib/google-identity';
import { supabase } from '@/lib/supabase';

const MENU_ID = 'account-menu';

function Avatar({ user, className = '' }: { user: User; className?: string }) {
  const { firstName, picture } = getProfile(user);
  const [hasFailed, setHasFailed] = useState(false);

  return (
    <span className={`avatar ${className}`} aria-hidden="true">
      {picture && !hasFailed ? (
        // Google refuses some pictures when the request names the site it came from
        <Image src={picture} alt="" width={96} height={96} referrerPolicy="no-referrer" onError={() => setHasFailed(true)} unoptimized />
      ) : (
        (firstName || user.email || 'A').charAt(0).toUpperCase()
      )}
    </span>
  );
}

/** Starts the download early, so that the button is there when the dialog opens. */
function preloadGoogle() {
  if (isGoogleConfigured) loadGoogle().catch(() => {});
}

/** A sign-in button, or the account menu once signed in. */
export function AccountButton() {
  const { user, isAdmin, isLoading, openSignIn } = useAuth();
  const { bookmarkedTools } = useBookmarks();
  const pathname = usePathname();
  const router = useRouter();
  const showSnackbar = useSnackbar();

  if (isLoading || (!user && pathname === '/login')) return null;

  if (!user) {
    return (
      <button type="button" className="btn btn-tonal state" onClick={openSignIn} onPointerEnter={preloadGoogle}>
        Sign in
      </button>
    );
  }

  const closeMenu = () => document.getElementById(MENU_ID)?.hidePopover();

  const signOut = async () => {
    closeMenu();
    // Only this browser, so that other devices stay signed in
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      showSnackbar('Could not sign out. Try again.');
      return;
    }
    showSnackbar('Signed out');
    if (pathname.startsWith('/admin')) router.push('/');
  };

  const { firstName } = getProfile(user);

  return (
    <>
      <button type="button" className="icon-btn state" popoverTarget={MENU_ID} aria-label="Account">
        <Avatar user={user} />
      </button>
      <div id={MENU_ID} popover="auto" className="overlay account-menu">
        <div className="px-4 pt-4 pb-5 text-center">
          <p className="title-small truncate">{user.email}</p>
          <Avatar user={user} className="avatar-large mx-auto mt-4 mb-2" />
          <p className="title-large">Hi{firstName && `, ${firstName}`}!</p>
        </div>
        <div className="account-menu-list">
          <Link href="/bookmarks" className="list-row state" onClick={closeMenu}>
            <Icon name="bookmark" />
            <span className="flex-1">Saved tools</span>
            <span className="text-muted">{bookmarkedTools.length}</span>
          </Link>
          {isAdmin && (
            <Link href="/admin" className="list-row state" onClick={closeMenu}>
              <Icon name="shield_person" />
              Manage tools
            </Link>
          )}
          <button type="button" className="list-row state" onClick={signOut}>
            <Icon name="logout" />
            Sign out
          </button>
        </div>
      </div>
    </>
  );
}
