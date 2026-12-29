'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';
import { addBookmark as addBookmarkToSupabase, removeBookmark as removeBookmarkFromSupabase, getUserBookmarks } from '@/services/bookmarksService';

interface BookmarksContextType {
  bookmarkedTools: string[]; // Array of tool IDs
  setBookmarked: (toolId: string, saved: boolean) => Promise<boolean>;
  isBookmarked: (toolId: string) => boolean;
  isLoading: boolean;
}

const BookmarksContext = createContext<BookmarksContextType | undefined>(undefined);

export function BookmarksProvider({ children }: { children: ReactNode }) {
  // Initialize with empty array to avoid hydration mismatch
  const [bookmarkedTools, setBookmarkedTools] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Check for authenticated user and set up auth state listener
  useEffect(() => {
    if (typeof window === 'undefined' || !isSupabaseAvailable) return;

    // Get current session
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUserId(session?.user?.id || null);
    };

    checkSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id || null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Load bookmarks from Supabase if user is authenticated, otherwise from localStorage
  useEffect(() => {
    let active = true;

    const readLocalBookmarks = (): string[] => {
      try {
        const parsed = JSON.parse(localStorage.getItem('aitools-bookmarks') || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    const loadBookmarks = async () => {
      setIsLoading(true);
      let bookmarks: string[] = [];
      try {
        bookmarks = userId ? await getUserBookmarks(userId) : readLocalBookmarks();
      } catch (err) {
        console.error('Could not load bookmarks:', err);
      }
      if (!active) return;
      setBookmarkedTools(bookmarks);
      setIsLoading(false);
    };

    loadBookmarks();
    return () => { active = false; };
  }, [userId]);

  // Save bookmarks to localStorage if user is not authenticated
  useEffect(() => {
    if (typeof window === 'undefined' || isLoading || userId) return;
    localStorage.setItem('aitools-bookmarks', JSON.stringify(bookmarkedTools));
  }, [bookmarkedTools, isLoading, userId]);

  /** Saves or removes a tool. Returns false when the change could not be stored. */
  const setBookmarked = async (toolId: string, saved: boolean): Promise<boolean> => {
    try {
      if (userId) {
        await (saved ? addBookmarkToSupabase : removeBookmarkFromSupabase)(userId, toolId);
      }
      setBookmarkedTools(prev => {
        const others = prev.filter(id => id !== toolId);
        return saved ? [...others, toolId] : others;
      });
      return true;
    } catch {
      return false;
    }
  };

  const isBookmarked = (toolId: string) => bookmarkedTools.includes(toolId);

  return (
    <BookmarksContext.Provider
      value={{
        bookmarkedTools,
        setBookmarked,
        isBookmarked,
        isLoading
      }}
    >
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const context = useContext(BookmarksContext);
  if (context === undefined) {
    throw new Error('useBookmarks must be used within a BookmarksProvider');
  }
  return context;
}
