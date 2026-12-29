'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';
import { addBookmark as addBookmarkToSupabase, removeBookmark as removeBookmarkFromSupabase, getUserBookmarks } from '@/services/bookmarksService';

interface BookmarksContextType {
  bookmarkedTools: string[]; // Array of tool IDs
  addBookmark: (toolId: string) => void;
  removeBookmark: (toolId: string) => void;
  isBookmarked: (toolId: string) => boolean;
  toggleBookmark: (toolId: string) => void;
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

  // Add a tool to bookmarks
  const addBookmark = async (toolId: string) => {
    if (bookmarkedTools.includes(toolId)) return;

    try {
      if (userId) {
        // User is authenticated, save to Supabase
        await addBookmarkToSupabase(userId, toolId);
      }
      // Update local state regardless
      setBookmarkedTools(prev => [...prev, toolId]);
    } catch {
      // Silent fail for bookmark operations - UI will remain consistent
    }
  };

  // Remove a tool from bookmarks
  const removeBookmark = async (toolId: string) => {
    try {
      if (userId) {
        // User is authenticated, remove from Supabase
        await removeBookmarkFromSupabase(userId, toolId);
      }
      // Update local state regardless
      setBookmarkedTools(prev => prev.filter(id => id !== toolId));
    } catch {
      // Silent fail for bookmark operations - UI will remain consistent
    }
  };

  // Check if a tool is bookmarked
  const isBookmarked = (toolId: string) => {
    return bookmarkedTools.includes(toolId);
  };

  // Toggle bookmark status
  const toggleBookmark = (toolId: string) => {
    if (isBookmarked(toolId)) {
      removeBookmark(toolId);
    } else {
      addBookmark(toolId);
    }
  };

  return (
    <BookmarksContext.Provider
      value={{
        bookmarkedTools,
        addBookmark,
        removeBookmark,
        isBookmarked,
        toggleBookmark,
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
