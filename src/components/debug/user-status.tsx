'use client';

import { useState, useEffect } from 'react';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';

export function UserStatus() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseAvailable) return;

    const checkStatus = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();
          setProfile(profile);
        }
      } catch (error) {
        console.error('Error checking user status:', error);
      } finally {
        setLoading(false);
      }
    };

    checkStatus();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        setProfile(profile);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!isSupabaseAvailable) {
    return (
      <div className="fixed bottom-4 right-4 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-lg">
        <p className="text-sm font-medium">Supabase not configured</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="fixed bottom-4 right-4 bg-muted border border-border p-4 rounded-lg">
        <p className="text-sm">Loading user status...</p>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-muted border border-border p-4 rounded-lg max-w-sm">
      <h3 className="font-medium mb-2">Debug: User Status</h3>
      <div className="text-sm space-y-1">
        <p><strong>Logged in:</strong> {user ? 'Yes' : 'No'}</p>
        {user && (
          <>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>User ID:</strong> {user.id}</p>
            <p><strong>Profile exists:</strong> {profile ? 'Yes' : 'No'}</p>
            {profile && (
              <>
                <p><strong>Role:</strong> {profile.role}</p>
                <p><strong>Is Admin:</strong> {profile.role === 'admin' ? 'Yes' : 'No'}</p>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
