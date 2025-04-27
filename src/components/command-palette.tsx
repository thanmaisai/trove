'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Tag, Bookmark } from 'lucide-react';
import { useBookmarks } from '@/context/bookmarks-context';
import { AITool } from '@/types';
import Image from 'next/image';
import { extractDomain } from '@/lib/favicon';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (query: string) => void;
  onCategorySelect: (category: string) => void;
  tools: AITool[];
  categories: string[];
}

export function CommandPalette({
  isOpen,
  onClose,
  onSearch,
  onCategorySelect,
  tools,
  categories
}: CommandPaletteProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTools, setFilteredTools] = useState<AITool[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'tools' | 'categories' | 'bookmarks'>('tools');
  const { bookmarkedTools } = useBookmarks();
  const inputRef = useRef<HTMLInputElement>(null);

  // Clear search query and reset tab when command palette is closed
  // Memoize this function to avoid dependency issues in useEffect
  const handleClose = useCallback(() => {
    setSearchQuery('');
    setActiveTab('tools'); // Reset to tools tab
    setSelectedIndex(0);   // Reset selection
    onClose();
  }, [onClose]);

  // Filter tools based on search query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredTools([]); // Show no tools when no query
    } else {
      const filtered = tools.filter(tool =>
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredTools(filtered.slice(0, 8)); // Limit to 8 results
    }
    setSelectedIndex(0);
  }, [searchQuery, tools]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          if (activeTab === 'tools') {
            setSelectedIndex(prev => (prev < filteredTools.length - 1 ? prev + 1 : prev));
          } else if (activeTab === 'categories') {
            setSelectedIndex(prev => (prev < categories.length - 1 ? prev + 1 : prev));
          } else if (activeTab === 'bookmarks') {
            const bookmarkedItems = tools.filter(tool => bookmarkedTools.includes(tool.id));
            setSelectedIndex(prev => (prev < bookmarkedItems.length - 1 ? prev + 1 : prev));
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (activeTab === 'tools' && filteredTools.length > 0) {
            window.open(filteredTools[selectedIndex].url, '_blank');
            handleClose();
          } else if (activeTab === 'categories') {
            if (searchQuery.trim() === '') {
              // When no search, use the visible categories
              if (selectedIndex < categories.length) {
                onCategorySelect(categories[selectedIndex]);
                // Close without resetting tab
                setSearchQuery('');
                setSelectedIndex(0);
                onClose();
              }
            } else {
              // When searching, use the filtered categories
              const filteredCategories = categories.filter(category =>
                category.toLowerCase().includes(searchQuery.toLowerCase())
              );
              if (selectedIndex < filteredCategories.length) {
                onCategorySelect(filteredCategories[selectedIndex]);
                // Close without resetting tab
                setSearchQuery('');
                setSelectedIndex(0);
                onClose();
              }
            }
          } else if (activeTab === 'bookmarks') {
            const bookmarkedItems = tools.filter(tool => bookmarkedTools.includes(tool.id));
            if (selectedIndex < bookmarkedItems.length) {
              window.open(bookmarkedItems[selectedIndex].url, '_blank');
              handleClose();
            }
          }
          break;
        case 'Escape':
          e.preventDefault();
          handleClose();
          break;
        case 'Tab':
          e.preventDefault();
          // Cycle through tabs: tools -> categories -> bookmarks -> tools
          setActiveTab(prev => {
            if (prev === 'tools') return 'categories';
            if (prev === 'categories') return 'bookmarks';
            return 'tools';
          });
          setSelectedIndex(0);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredTools, categories, activeTab, onClose, onCategorySelect, bookmarkedTools, handleClose, searchQuery, tools]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    onSearch(e.target.value);
  };

  // Handle clicking on a tool
  const handleToolClick = (tool: AITool) => {
    window.open(tool.url, '_blank');
    handleClose();
  };

  // Handle clicking on a category
  const handleCategoryClick = (category: string) => {
    // First call onCategorySelect to navigate
    onCategorySelect(category);

    // Then close the command palette
    handleClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          {/* Command palette - more compact */}
          <motion.div
            className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-md z-50"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <div className="glass-card border border-border/20 rounded-xl shadow-lg overflow-hidden">
              {/* Search input */}
              <div className="flex items-center px-4 py-3 border-b border-border/20">
                <Search className="h-4 w-4 text-muted-foreground mr-2" />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search..."
                  className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  autoFocus
                />
                <button
                  onClick={handleClose}
                  className="p-1 rounded-md hover:bg-accent/50 transition-colors"
                >
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-border/20">
                <button
                  className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === 'tools' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'
                  }`}
                  onClick={() => {
                    setActiveTab('tools');
                    setSelectedIndex(0);
                  }}
                >
                  Tools
                </button>
                <button
                  className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === 'categories' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'
                  }`}
                  onClick={() => {
                    setActiveTab('categories');
                    setSelectedIndex(0);
                  }}
                >
                  Categories
                </button>
                <button
                  className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === 'bookmarks' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'
                  }`}
                  onClick={() => {
                    setActiveTab('bookmarks');
                    setSelectedIndex(0);
                  }}
                >
                  Bookmarks
                </button>
              </div>

              {/* Results - more compact */}
              <div className="max-h-[250px] overflow-y-auto">
                {activeTab === 'tools' && (
                  <>
                    {searchQuery.trim() === '' ? (
                      <div className="px-3 py-6 text-center">
                        <Search className="h-5 w-5 text-muted-foreground mx-auto mb-2 opacity-50" />
                        <p className="text-xs text-muted-foreground">Type to search for AI tools...</p>
                      </div>
                    ) : filteredTools.length > 0 ? (
                      <ul>
                        {filteredTools.map((tool, index) => (
                          <li key={tool.id}>
                            <button
                              className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                                selectedIndex === index ? 'bg-accent/50' : ''
                              }`}
                              onClick={() => handleToolClick(tool)}
                              onMouseEnter={() => setSelectedIndex(index)}
                            >
                              <div className="h-5 w-5 relative rounded-md overflow-hidden">
                                <Image
                                  src={tool.favicon || (tool.url ? `https://logo.clearbit.com/${encodeURIComponent(extractDomain(tool.url))}` : '/placeholder-icon.svg')}
                                  alt={tool.name}
                                  fill
                                  sizes="20px"
                                  className="object-cover"
                                  unoptimized={true}
                                  suppressHydrationWarning
                                  onError={(e) => {
                                    try {
                                      const target = e.target as HTMLImageElement;
                                      const domain = extractDomain(tool.url);

                                      if (target && domain) {
                                        // Try Google's favicon service as a fallback
                                        target.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
                                        return;
                                      }

                                      // If all favicon services fail, show the first letter
                                      if (target && target.parentElement) {
                                        target.style.display = 'none';
                                        const letterSpan = document.createElement('span');
                                        letterSpan.textContent = tool.name.charAt(0).toUpperCase();
                                        letterSpan.className = 'text-xs font-bold';
                                        target.parentElement.appendChild(letterSpan);
                                      }
                                    } catch (error) {
                                      console.error('Error handling favicon load failure:', error);
                                    }
                                  }}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-xs truncate">{tool.name}</div>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="px-3 py-4 text-center text-muted-foreground text-xs">
                        <p>No results found</p>
                      </div>
                    )}
                  </>
                )}

                {activeTab === 'categories' && (
                  <>
                    {searchQuery.trim() === '' ? (
                      <ul>
                        {categories.map((category, index) => (
                          <li key={category}>
                            <button
                              className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                                selectedIndex === index ? 'bg-accent/50' : ''
                              }`}
                              onClick={() => handleCategoryClick(category)}
                              onMouseEnter={() => setSelectedIndex(index)}
                            >
                              <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center">
                                <Tag className="h-3 w-3 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-xs">{category}</div>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <ul>
                        {categories
                          .filter(category =>
                            category.toLowerCase().includes(searchQuery.toLowerCase())
                          )
                          .map((category, index) => (
                            <li key={category}>
                              <button
                                className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                                  selectedIndex === index ? 'bg-accent/50' : ''
                                }`}
                                onClick={() => handleCategoryClick(category)}
                                onMouseEnter={() => setSelectedIndex(index)}
                              >
                                <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center">
                                  <Tag className="h-3 w-3 text-primary" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-xs">{category}</div>
                                </div>
                              </button>
                            </li>
                          ))}
                      </ul>
                    )}
                  </>
                )}

                {activeTab === 'bookmarks' && (
                  <>
                    {bookmarkedTools.length === 0 ? (
                      <div className="px-3 py-6 text-center">
                        <Bookmark className="h-5 w-5 text-muted-foreground mx-auto mb-2 opacity-50" />
                        <p className="text-xs text-muted-foreground">No bookmarked tools yet</p>
                        <p className="text-[10px] text-muted-foreground mt-1">Click the star icon on any tool to bookmark it</p>
                      </div>
                    ) : searchQuery.trim() === '' ? (
                      <ul>
                        {tools
                          .filter(tool => bookmarkedTools.includes(tool.id))
                          .map((tool, index) => (
                            <li key={tool.id}>
                              <button
                                className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                                  selectedIndex === index ? 'bg-accent/50' : ''
                                }`}
                                onClick={() => handleToolClick(tool)}
                                onMouseEnter={() => setSelectedIndex(index)}
                              >
                                <div className="h-5 w-5 relative rounded-md overflow-hidden">
                                  <Image
                                    src={tool.favicon || (tool.url ? `https://logo.clearbit.com/${encodeURIComponent(extractDomain(tool.url))}` : '/placeholder-icon.svg')}
                                    alt={tool.name}
                                    fill
                                    sizes="20px"
                                    className="object-cover"
                                    unoptimized={true}
                                    suppressHydrationWarning
                                    onError={(e) => {
                                      try {
                                        const target = e.target as HTMLImageElement;
                                        const domain = extractDomain(tool.url);

                                        if (target && domain) {
                                          // Try Google's favicon service as a fallback
                                          target.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
                                          return;
                                        }

                                        // If all favicon services fail, show the first letter
                                        if (target && target.parentElement) {
                                          target.style.display = 'none';
                                          const letterSpan = document.createElement('span');
                                          letterSpan.textContent = tool.name.charAt(0).toUpperCase();
                                          letterSpan.className = 'text-xs font-bold';
                                          target.parentElement.appendChild(letterSpan);
                                        }
                                      } catch (error) {
                                        console.error('Error handling favicon load failure:', error);
                                      }
                                    }}
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-xs truncate">{tool.name}</div>
                                </div>
                              </button>
                            </li>
                          ))}
                      </ul>
                    ) : (
                      <ul>
                        {tools
                          .filter(tool =>
                            bookmarkedTools.includes(tool.id) &&
                            (tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             tool.description.toLowerCase().includes(searchQuery.toLowerCase()))
                          )
                          .map((tool, index) => (
                            <li key={tool.id}>
                              <button
                                className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                                  selectedIndex === index ? 'bg-accent/50' : ''
                                }`}
                                onClick={() => handleToolClick(tool)}
                                onMouseEnter={() => setSelectedIndex(index)}
                              >
                                <div className="h-5 w-5 relative rounded-md overflow-hidden">
                                  <Image
                                    src={tool.favicon || (tool.url ? `https://logo.clearbit.com/${encodeURIComponent(extractDomain(tool.url))}` : '/placeholder-icon.svg')}
                                    alt={tool.name}
                                    fill
                                    sizes="20px"
                                    className="object-cover"
                                    unoptimized={true}
                                    suppressHydrationWarning
                                    onError={(e) => {
                                      try {
                                        const target = e.target as HTMLImageElement;
                                        const domain = extractDomain(tool.url);

                                        if (target && domain) {
                                          // Try Google's favicon service as a fallback
                                          target.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
                                          return;
                                        }

                                        // If all favicon services fail, show the first letter
                                        if (target && target.parentElement) {
                                          target.style.display = 'none';
                                          const letterSpan = document.createElement('span');
                                          letterSpan.textContent = tool.name.charAt(0).toUpperCase();
                                          letterSpan.className = 'text-xs font-bold';
                                          target.parentElement.appendChild(letterSpan);
                                        }
                                      } catch (error) {
                                        console.error('Error handling favicon load failure:', error);
                                      }
                                    }}
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-xs truncate">{tool.name}</div>
                                </div>
                              </button>
                            </li>
                          ))}
                      </ul>
                    )}
                  </>
                )}
              </div>

              {/* Minimal footer */}
              <div className="px-3 py-1.5 border-t border-border/20 text-[10px] text-muted-foreground">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span>↑↓ navigate</span>
                    <span>↵ select</span>
                  </div>
                  <span>Tab to switch</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
