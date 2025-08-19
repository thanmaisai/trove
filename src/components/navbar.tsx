'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AnimatedContainer } from './animated-container';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Menu, Moon, Sun, X, Sparkles, Bookmark } from 'lucide-react';
import { AuthButton } from './auth/auth-button';
import { supabase, isSupabaseAvailable } from '@/lib/supabase';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Instant theme toggle with no transitions - memoized with useCallback
  const toggleTheme = useCallback(() => {
    const newTheme = !isDarkMode;

    // Apply theme to document first (before state update)
    if (newTheme) {
      // Force immediate repaint
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
      // Trigger reflow
      void document.documentElement.offsetHeight;
    } else {
      // Force immediate repaint
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
      // Trigger reflow
      void document.documentElement.offsetHeight;
    }

    // Update the state after DOM changes
    setIsDarkMode(newTheme);

    // Save to localStorage
    localStorage.setItem('theme', newTheme ? 'dark' : 'light');
  }, [isDarkMode]);

  // Initialize theme based on localStorage or system preference
  useEffect(() => {
    // Check localStorage first
    const savedTheme = localStorage.getItem('theme');

    if (savedTheme) {
      // Use saved preference
      const isDark = savedTheme === 'dark';
      setIsDarkMode(isDark);

      // Apply theme immediately with no transition
      if (isDark) {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
        // Trigger reflow
        void document.documentElement.offsetHeight;
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
        // Trigger reflow
        void document.documentElement.offsetHeight;
      }
    } else {
      // Use system preference
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setIsDarkMode(isDark);

      // Apply theme immediately with no transition
      if (isDark) {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
        // Trigger reflow
        void document.documentElement.offsetHeight;
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
        // Trigger reflow
        void document.documentElement.offsetHeight;
      }

      // Save to localStorage
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    }
  }, []);

  // Handle scroll event to change navbar appearance - memoized with useCallback
  const handleScroll = useCallback(() => {
    // Use requestAnimationFrame for better performance
    requestAnimationFrame(() => {
      setIsScrolled(window.scrollY > 10);
    });
  }, []);

  // Add scroll event listener
  useEffect(() => {
    // Check initial scroll position
    handleScroll();

    // Add throttled scroll listener for better performance
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // Track admin status based on Supabase auth user and profile role
  useEffect(() => {
    if (!isSupabaseAvailable) return;

    const checkAdminStatus = async (user: any) => {
      if (!user) {
        setIsAdmin(false);
        return;
      }

      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        setIsAdmin(profile?.role === 'admin');
      } catch (error) {
        console.error('Error checking admin status:', error);
        setIsAdmin(false);
      }
    };

    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      await checkAdminStatus(user);
    };

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      await checkAdminStatus(session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <>
      <AnimatedContainer
        className={`fixed top-0 left-0 right-0 z-50 ${
          isScrolled ? 'py-3 glass-nav shadow-md' : 'py-5 bg-transparent'
        }`}
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <motion.div
                className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-glow"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Sparkles className="h-5 w-5" />
              </motion.div>
              <span className="font-bold text-xl hidden sm:inline-block">AI Tools Handbook</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-6">
              <Link href="/" className="text-foreground hover:text-primary transition-colors">
                Home
              </Link>
              <Link href="/about" className="text-foreground hover:text-primary transition-colors">
                About
              </Link>
              <Link href="/bookmarks" className="text-foreground hover:text-primary transition-colors flex items-center gap-1.5">
                <Bookmark size={16} />
                <span>Bookmarks</span>
              </Link>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground hover:text-primary transition-colors"
              >
                <span className="font-medium">GitHub</span>
              </a>
              {/* Debug: Always show admin button for testing */}
              <button
                onClick={async () => {
                  console.log('Admin button clicked, navigating to /admin');
                  console.log('Current isAdmin state:', isAdmin);

                  // Double-check admin status
                  try {
                    const { data: { user } } = await supabase.auth.getUser();
                    console.log('Current user:', user?.email);

                    if (user) {
                      const { data: profile } = await supabase
                        .from('profiles')
                        .select('role')
                        .eq('id', user.id)
                        .single();
                      console.log('Current profile role:', profile?.role);
                    }
                  } catch (error) {
                    console.error('Error checking admin status:', error);
                  }

                  window.location.href = '/admin';
                }}
                className="text-foreground hover:text-primary transition-colors cursor-pointer"
              >
                Update Tools (Debug)
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full glass-button hover:shadow-glow transition-colors"
                aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <AuthButton />
            </div>

            {/* Mobile Menu Button */}
            <div className="flex items-center space-x-4 md:hidden">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full glass-button hover:shadow-glow transition-colors"
                aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="p-2 rounded-full glass-button hover:shadow-glow transition-all"
              >
                <Menu size={20} />
              </button>
            </div>
          </div>
        </div>
      </AnimatedContainer>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
          <div className="fixed inset-y-0 right-0 w-full max-w-xs glass-card shadow-lg p-6">
            <div className="flex items-center justify-between mb-8">
              <Link href="/" className="flex items-center space-x-2">
                <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white">
                  <Sparkles className="h-5 w-5" />
                </div>
                <span className="font-bold text-xl">AI Tools</span>
              </Link>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-full glass-button hover:shadow-glow transition-all"
              >
                <X size={20} />
              </button>
            </div>
            <nav className="flex flex-col space-y-6">
              <Link
                href="/"
                className="text-foreground hover:text-primary transition-colors text-lg"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                href="/about"
                className="text-foreground hover:text-primary transition-colors text-lg"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                About
              </Link>
              <Link
                href="/bookmarks"
                className="text-foreground hover:text-primary transition-colors text-lg flex items-center gap-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Bookmark size={18} />
                Bookmarks
              </Link>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground hover:text-primary transition-colors text-lg"
              >
                GitHub
              </a>
              {isAdmin && (
                <button
                  onClick={() => {
                    console.log('Mobile admin button clicked, navigating to /admin');
                    setIsMobileMenuOpen(false);
                    window.location.href = '/admin';
                  }}
                  className="text-foreground hover:text-primary transition-colors text-lg cursor-pointer"
                >
                  Update Tools
                </button>
              )}
              <div className="mt-2">
                <AuthButton />
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
