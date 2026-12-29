'use client';

import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { getProfile, useAuth } from '@/context/auth-context';
import { useSnackbar } from '@/context/snackbar-context';
import { addBookmark, addBookmarks, getUserBookmarks, removeBookmark } from '@/services/bookmarksService';

const STORAGE_KEY = 'aitools-bookmarks';

interface BookmarksContextType {
  /** Ids of the saved tools: from the account when signed in, otherwise from this browser. */
  bookmarkedTools: string[];
  setBookmarked: (toolId: string, saved: boolean) => Promise<boolean>;
  isBookmarked: (toolId: string) => boolean;
  isLoading: boolean;
}

const BookmarksContext = createContext<BookmarksContextType | undefined>(undefined);

function readLocalBookmarks(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Moves what was saved in this browser into the account. Returns how many tools moved. */
async function moveLocalBookmarks(userId: string): Promise<number> {
  const ids = readLocalBookmarks();
  if (ids.length === 0) return 0;
  const count = await addBookmarks(userId, ids);
  localStorage.removeItem(STORAGE_KEY);
  return count;
}

export function BookmarksProvider({ children }: { children: ReactNode }) {
  // Starts empty because the server cannot read this browser's bookmarks
  const [bookmarkedTools, setBookmarkedTools] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isLoading: isLoadingUser } = useAuth();
  const showSnackbar = useSnackbar();
  const wasSignedOut = useRef(false);
  const userId = user?.id;
  const { firstName } = getProfile(user);

  useEffect(() => {
    if (isLoadingUser) return;
    let active = true;

    const load = async () => {
      if (!userId) {
        wasSignedOut.current = true;
        setBookmarkedTools(readLocalBookmarks());
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      let moved = 0;
      let bookmarks: string[] = [];
      try {
        moved = await moveLocalBookmarks(userId);
      } catch (error) {
        // They stay in this browser, and the next visit tries again
        console.error('Could not move bookmarks to the account:', error);
      }
      try {
        bookmarks = await getUserBookmarks(userId);
      } catch (error) {
        console.error('Could not load bookmarks:', error);
      }
      if (!active) return;
      setBookmarkedTools(bookmarks);
      setIsLoading(false);

      if (!wasSignedOut.current) return;
      wasSignedOut.current = false;
      const welcome = firstName ? `Welcome, ${firstName}` : 'You’re signed in';
      showSnackbar(
        moved ? `${welcome}. ${moved} saved ${moved === 1 ? 'item is' : 'items are'} now in your account.` : welcome
      );
    };

    load();
    return () => { active = false; };
  }, [userId, firstName, isLoadingUser, showSnackbar]);

  /** Saves or removes a tool. Returns false when the change could not be stored. */
  const setBookmarked = async (toolId: string, saved: boolean): Promise<boolean> => {
    const update = (ids: string[]) => {
      const others = ids.filter(id => id !== toolId);
      return saved ? [...others, toolId] : others;
    };
    try {
      if (userId) await (saved ? addBookmark : removeBookmark)(userId, toolId);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(update(readLocalBookmarks())));
      setBookmarkedTools(update);
      return true;
    } catch {
      return false;
    }
  };

  const isBookmarked = (toolId: string) => bookmarkedTools.includes(toolId);

  return (
    <BookmarksContext.Provider value={{ bookmarkedTools, setBookmarked, isBookmarked, isLoading }}>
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
