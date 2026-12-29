'use client';

import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';

interface AuthState {
  user: User | null;
  isAdmin: boolean;
  /** True until the first check finishes. */
  isLoading: boolean;
}

interface AuthContextType extends AuthState {
  isSignInOpen: boolean;
  /** Opens the sign-in dialog on top of the current page. */
  openSignIn: () => void;
  closeSignIn: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, isAdmin: false, isLoading: isSupabaseAvailable });
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const openSignIn = useCallback(() => setIsSignInOpen(true), []);
  const closeSignIn = useCallback(() => setIsSignInOpen(false), []);

  useEffect(() => {
    if (!isSupabaseAvailable) return;
    let active = true;

    const load = async (user: User | null) => {
      let isAdmin = false;
      if (user) {
        const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
        isAdmin = data?.role === 'admin';
      }
      if (!active) return;
      setState({ user, isAdmin, isLoading: false });
      if (user) setIsSignInOpen(false);
    };

    // Reports the current session once at the start, then every change
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Supabase holds a lock during this callback, so queries must start after it returns
      setTimeout(() => load(session?.user ?? null), 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, isSignInOpen, openSignIn, closeSignIn }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}

/** Name and picture from the Google account. Both can be missing. */
export function getProfile(user: User | null) {
  const { full_name: fullName, avatar_url: picture } = user?.user_metadata ?? {};
  return {
    firstName: typeof fullName === 'string' ? fullName.trim().split(/\s+/)[0] : '',
    picture: typeof picture === 'string' ? picture : '',
  };
}
