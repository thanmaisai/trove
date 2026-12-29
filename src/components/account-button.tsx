'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Icon } from '@/components/icon';
import { useAuth } from '@/context/auth-context';
import { useSnackbar } from '@/context/snackbar-context';
import { supabase } from '@/lib/supabase';

const MENU_ID = 'account-menu';

/** A sign-in button, or the account menu once signed in. */
export function AccountButton() {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const showSnackbar = useSnackbar();

  if (isLoading || pathname === '/login') return null;

  if (!user) {
    return (
      <Link href="/login" className="btn btn-tonal state">
        Sign in
      </Link>
    );
  }

  const signOut = async () => {
    document.getElementById(MENU_ID)?.hidePopover();
    const { error } = await supabase.auth.signOut();
    if (error) {
      showSnackbar('Could not sign out. Try again.');
      return;
    }
    if (pathname.startsWith('/admin')) router.push('/');
  };

  return (
    <>
      <button type="button" className="icon-btn avatar state" popoverTarget={MENU_ID} aria-label="Account">
        {(user.email ?? 'A').charAt(0).toUpperCase()}
      </button>
      <div id={MENU_ID} popover="auto" className="account-menu">
        <p className="truncate px-4 py-3 text-muted">{user.email}</p>
        <button type="button" className="list-row state" onClick={signOut}>
          <Icon name="logout" />
          <span className="body-large">Sign out</span>
        </button>
      </div>
    </>
  );
}
