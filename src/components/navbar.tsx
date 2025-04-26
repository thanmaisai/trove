'use client';

import { AnimatedContainer } from './animated-container';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { GithubIcon, Menu, Moon, Sun, X, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Check if user prefers dark mode
  useEffect(() => {
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setIsDarkMode(isDark);
  }, []);

  // Handle scroll event to change navbar appearance
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <AnimatedContainer
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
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
              <Link href="#categories" className="text-foreground hover:text-primary transition-colors">
                Categories
              </Link>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground hover:text-primary transition-colors"
              >
                <GithubIcon size={20} />
              </a>
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="p-2 rounded-full glass-button hover:shadow-glow transition-all"
              >
                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>

            {/* Mobile Menu Button */}
            <div className="flex items-center space-x-4 md:hidden">
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="p-2 rounded-full glass-button hover:shadow-glow transition-all"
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
                href="#categories"
                className="text-foreground hover:text-primary transition-colors text-lg"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Categories
              </Link>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground hover:text-primary transition-colors text-lg"
              >
                GitHub
              </a>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
