'use client';

// No need to import AITool as we're only using IDs
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface BookmarksContextType {
  bookmarkedTools: string[]; // Array of tool IDs
  addBookmark: (toolId: string) => void;
  removeBookmark: (toolId: string) => void;
  isBookmarked: (toolId: string) => boolean;
  toggleBookmark: (toolId: string) => void;
}

const BookmarksContext = createContext<BookmarksContextType | undefined>(undefined);

export function BookmarksProvider({ children }: { children: ReactNode }) {
  // Initialize with empty array to avoid hydration mismatch
  const [bookmarkedTools, setBookmarkedTools] = useState<string[]>([]);
  // Track if we've loaded from localStorage
  const [isLoaded, setIsLoaded] = useState(false);

  // Load bookmarks from localStorage on initial render (client-side only)
  useEffect(() => {
    // Skip if already loaded or not in browser
    if (isLoaded || typeof window === 'undefined') return;

    const savedBookmarks = localStorage.getItem('aitools-bookmarks');
    if (savedBookmarks) {
      try {
        const parsedBookmarks = JSON.parse(savedBookmarks);
        if (Array.isArray(parsedBookmarks)) {
          setBookmarkedTools(parsedBookmarks);
        }
      } catch (error) {
        console.error('Error parsing bookmarks from localStorage:', error);
      }
    }
    setIsLoaded(true);
  }, [isLoaded]);

  // Save bookmarks to localStorage whenever they change (client-side only)
  useEffect(() => {
    if (typeof window === 'undefined' || !isLoaded) return;
    localStorage.setItem('aitools-bookmarks', JSON.stringify(bookmarkedTools));
  }, [bookmarkedTools, isLoaded]);

  // Add a tool to bookmarks
  const addBookmark = (toolId: string) => {
    if (!bookmarkedTools.includes(toolId)) {
      setBookmarkedTools(prev => [...prev, toolId]);
    }
  };

  // Remove a tool from bookmarks
  const removeBookmark = (toolId: string) => {
    setBookmarkedTools(prev => prev.filter(id => id !== toolId));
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
        toggleBookmark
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
