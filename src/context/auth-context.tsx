'use client';

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';

interface AuthState {
  user: User | null;
  isAdmin: boolean;
  /** True until the first check finishes. */
  isLoading: boolean;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, isAdmin: false, isLoading: isSupabaseAvailable });

  useEffect(() => {
    if (!isSupabaseAvailable) return;
    let active = true;

    const load = async (user: User | null) => {
      let isAdmin = false;
      if (user) {
        const { data } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
        isAdmin = data?.role === 'admin';
      }
      if (active) setState({ user, isAdmin, isLoading: false });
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

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
