'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Tag, Bookmark, ChevronRight } from 'lucide-react';
import { useBookmarks } from '@/context/bookmarks-context';
import { AITool } from '@/types';
import { Favicon } from '@/components/favicon';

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

  // Get filtered tools
  const getFilteredTools = useCallback(() => {
    if (searchQuery.trim() === '') {
      return [];
    }
    return tools.filter(tool =>
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 8); // Limit to 8 results
  }, [searchQuery, tools]);

  // Update filtered tools when search query changes
  useEffect(() => {
    if (activeTab === 'tools') {
      setFilteredTools(getFilteredTools());
    }
    setSelectedIndex(0);
  }, [searchQuery, tools, activeTab, getFilteredTools]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      // Get the current items based on active tab
      let currentItems: any[] = [];
      if (activeTab === 'tools') {
        currentItems = filteredTools;
      } else if (activeTab === 'categories') {
        currentItems = searchQuery.trim() === ''
          ? categories
          : categories.filter(category => category.toLowerCase().includes(searchQuery.toLowerCase()));
      } else if (activeTab === 'bookmarks') {
        currentItems = tools.filter(tool => bookmarkedTools.includes(tool.id));
        if (searchQuery.trim() !== '') {
          currentItems = currentItems.filter(tool =>
            tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            tool.description.toLowerCase().includes(searchQuery.toLowerCase())
          );
        }
      }

      const maxIndex = currentItems.length - 1;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          if (maxIndex >= 0) {
            // Ensure we don't go past the end of the list
            const newIndex = selectedIndex < maxIndex ? selectedIndex + 1 : selectedIndex;
            setSelectedIndex(newIndex);

            // Scroll the selected item into view if needed
            const selectedElement = document.querySelector(`[data-command-index="${newIndex}"]`);
            if (selectedElement) {
              selectedElement.scrollIntoView({ block: 'nearest' });
            }
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (maxIndex >= 0) {
            // Ensure we don't go past the beginning of the list
            const newIndex = selectedIndex > 0 ? selectedIndex - 1 : 0;
            setSelectedIndex(newIndex);

            // Scroll the selected item into view if needed
            const selectedElement = document.querySelector(`[data-command-index="${newIndex}"]`);
            if (selectedElement) {
              selectedElement.scrollIntoView({ block: 'nearest' });
            }
          }
          break;
        case 'Enter':
          e.preventDefault();
          if (currentItems.length === 0) break;

          if (selectedIndex >= currentItems.length) {
            setSelectedIndex(0);
            break;
          }

          if (activeTab === 'tools') {
            window.open(currentItems[selectedIndex].url, '_blank');
            handleClose();
          } else if (activeTab === 'categories') {
            onCategorySelect(currentItems[selectedIndex]);
            setSearchQuery('');
            setSelectedIndex(0);
            onClose();
          } else if (activeTab === 'bookmarks') {
            window.open(currentItems[selectedIndex].url, '_blank');
            handleClose();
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
  }, [isOpen, selectedIndex, activeTab, onClose, onCategorySelect, handleClose, searchQuery, filteredTools, categories, tools, bookmarkedTools]);

  // Focus input when opened and reset state
  useEffect(() => {
    if (isOpen) {
      if (inputRef.current) {
        inputRef.current.focus();
      }
      // Reset the active tab to tools when opened
      setActiveTab('tools');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Reset selected index when active tab changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [activeTab]);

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
                                selectedIndex === index ? 'bg-primary/20 font-medium border-l-4 border-primary pl-[9px] shadow-sm text-primary animate-pulse-subtle rounded-r-md' : ''
                              }`}
                              onClick={() => handleToolClick(tool)}
                              onMouseEnter={() => setSelectedIndex(index)}
                              data-command-index={index}
                            >
                              <div className="h-5 w-5">
                                <Favicon
                                  url={tool.url}
                                  name={tool.name}
                                  size={20}
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs truncate">{tool.name}</div>
                              </div>
                              {selectedIndex === index && (
                                <ChevronRight className="h-3 w-3 text-primary animate-pulse-subtle" />
                              )}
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
                        {/* Special "All" button at the top */}
                        <li key="All">
                          <button
                            className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                              selectedIndex === 0 ? 'bg-primary/20 font-medium border-l-4 border-primary pl-[9px] shadow-sm text-primary' : ''
                            }`}
                            onClick={() => handleCategoryClick('All')}
                            onMouseEnter={() => setSelectedIndex(0)}
                            data-command-index={0}
                          >
                            <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center">
                              <Tag className="h-3 w-3 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs">All</div>
                            </div>
                            {selectedIndex === 0 && (
                              <ChevronRight className="h-3 w-3 text-primary animate-pulse-subtle" />
                            )}
                          </button>
                        </li>

                        {/* Other categories */}
                        {categories.filter(category => category !== 'All').map((category, index) => (
                          <li key={category}>
                            <button
                              className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                                selectedIndex === index + 1 ? 'bg-primary/20 font-medium border-l-4 border-primary pl-[9px] shadow-sm text-primary' : ''
                              }`}
                              onClick={() => handleCategoryClick(category)}
                              onMouseEnter={() => setSelectedIndex(index + 1)}
                              data-command-index={index + 1}
                            >
                              <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center">
                                <Tag className="h-3 w-3 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs">{category}</div>
                              </div>
                              {selectedIndex === index && (
                                <ChevronRight className="h-3 w-3 text-primary animate-pulse-subtle" />
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <ul>
                        {/* Include "All" in search if it matches */}
                        {'All'.toLowerCase().includes(searchQuery.toLowerCase()) && (
                          <li key="All">
                            <button
                              className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                                selectedIndex === 0 ? 'bg-primary/20 font-medium border-l-4 border-primary pl-[9px] shadow-sm text-primary' : ''
                              }`}
                              onClick={() => handleCategoryClick('All')}
                              onMouseEnter={() => setSelectedIndex(0)}
                              data-command-index={0}
                            >
                              <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center">
                                <Tag className="h-3 w-3 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs">All</div>
                              </div>
                              {selectedIndex === 0 && (
                                <ChevronRight className="h-3 w-3 text-primary animate-pulse-subtle" />
                              )}
                            </button>
                          </li>
                        )}

                        {/* Other matching categories */}
                        {categories
                          .filter(category =>
                            category !== 'All' && category.toLowerCase().includes(searchQuery.toLowerCase())
                          )
                          .map((category, index) => (
                            <li key={category}>
                              <button
                                className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-accent/50 transition-colors ${
                                  selectedIndex === index + ('All'.toLowerCase().includes(searchQuery.toLowerCase()) ? 1 : 0) ? 'bg-primary/20 font-medium border-l-4 border-primary pl-[9px] shadow-sm text-primary' : ''
                                }`}
                                onClick={() => handleCategoryClick(category)}
                                onMouseEnter={() => setSelectedIndex(index + ('All'.toLowerCase().includes(searchQuery.toLowerCase()) ? 1 : 0))}
                                data-command-index={index + ('All'.toLowerCase().includes(searchQuery.toLowerCase()) ? 1 : 0)}
                              >
                                <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center">
                                  <Tag className="h-3 w-3 text-primary" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs">{category}</div>
                                </div>
                                {selectedIndex === index && (
                                  <ChevronRight className="h-3 w-3 text-primary animate-pulse-subtle" />
                                )}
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
                                  selectedIndex === index ? 'bg-primary/20 font-medium border-l-4 border-primary pl-[9px] shadow-sm text-primary' : ''
                                }`}
                                onClick={() => handleToolClick(tool)}
                                onMouseEnter={() => setSelectedIndex(index)}
                                data-command-index={index}
                              >
                                <div className="h-5 w-5">
                                  <Favicon
                                    url={tool.url}
                                    name={tool.name}
                                    size={20}
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs truncate">{tool.name}</div>
                                </div>
                                {selectedIndex === index && (
                                  <ChevronRight className="h-3 w-3 text-primary animate-pulse-subtle" />
                                )}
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
                                  selectedIndex === index ? 'bg-primary/20 font-medium border-l-4 border-primary pl-[9px] shadow-sm text-primary' : ''
                                }`}
                                onClick={() => handleToolClick(tool)}
                                onMouseEnter={() => setSelectedIndex(index)}
                                data-command-index={index}
                              >
                                <div className="h-5 w-5">
                                  <Favicon
                                    url={tool.url}
                                    name={tool.name}
                                    size={20}
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs truncate">{tool.name}</div>
                                </div>
                                {selectedIndex === index && (
                                  <ChevronRight className="h-3 w-3 text-primary animate-pulse-subtle" />
                                )}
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
