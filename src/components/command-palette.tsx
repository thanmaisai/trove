'use client';

import { useEffect, useState, KeyboardEvent, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Search, X, Tag, Bookmark, ChevronRight } from 'lucide-react';
import { useBookmarks } from '@/context/bookmarks-context';
import { useCategories, useToolsByIds, useToolSearch } from '@/hooks/use-ai-tools';
import { AITool } from '@/types';
import { Favicon } from '@/components/favicon';

const TABS = ['tools', 'categories', 'bookmarks'] as const;
type Tab = (typeof TABS)[number];

const RESULT_LIMIT = 8;

interface Item {
  key: string;
  label: string;
  icon: ReactNode;
  select: () => void;
}

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Tab>('tools');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const { bookmarkedTools } = useBookmarks();
  const { data: bookmarks = [] } = useToolsByIds(bookmarkedTools);
  const { data: categories = [] } = useCategories();

  const query = search.trim().toLowerCase();
  const [debouncedQuery, setDebouncedQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 150);
    return () => clearTimeout(timer);
  }, [query]);
  const { data: results, isFetching } = useToolSearch(debouncedQuery, RESULT_LIMIT);
  const isSearching = query !== debouncedQuery || isFetching;

  const toolItem = (tool: AITool): Item => ({
    key: tool.id,
    label: tool.name,
    icon: <Favicon url={tool.url} name={tool.name} size={20} />,
    select: () => window.open(tool.url, '_blank', 'noopener,noreferrer'),
  });

  const categoryItem = (category: string): Item => ({
    key: category,
    label: category,
    icon: (
      <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center">
        <Tag className="h-3 w-3 text-primary" />
      </div>
    ),
    select: () => router.push(category === 'All' ? '/' : `/?category=${encodeURIComponent(category)}`),
  });

  const itemsByTab: Record<Tab, () => Item[]> = {
    tools: () => (query ? (results?.tools ?? []).map(toolItem) : []),
    categories: () => ['All', ...categories].filter(name => name.toLowerCase().includes(query)).map(categoryItem),
    bookmarks: () =>
      bookmarks
        .filter(tool => bookmarkedTools.includes(tool.id) && tool.name.toLowerCase().includes(query))
        .map(toolItem),
  };
  const items = itemsByTab[tab]();
  // Results can shrink under the selection while a new search loads
  const activeIndex = Math.min(selectedIndex, items.length - 1);

  const switchTab = (next: Tab) => {
    setTab(next);
    setSelectedIndex(0);
  };

  const selectItem = (item: Item) => {
    item.select();
    onClose();
  };

  const moveTo = (index: number) => {
    if (index < 0 || index >= items.length) return;
    setSelectedIndex(index);
    document.querySelector(`[data-command-index="${index}"]`)?.scrollIntoView({ block: 'nearest' });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      ArrowDown: () => moveTo(activeIndex + 1),
      ArrowUp: () => moveTo(activeIndex - 1),
      Enter: () => items[activeIndex] && selectItem(items[activeIndex]),
      Escape: onClose,
      Tab: () => {
        const step = e.shiftKey ? TABS.length - 1 : 1;
        switchTab(TABS[(TABS.indexOf(tab) + step) % TABS.length]);
      },
    };
    // Enter also confirms text from an input method, such as Japanese or Chinese
    if (!actions[e.key] || e.nativeEvent.isComposing) return;
    e.preventDefault();
    actions[e.key]();
  };

  const emptyMessage = {
    tools: !query ? 'Type to search for AI tools...' : isSearching ? 'Searching...' : 'No results found',
    categories: 'No matching categories',
    bookmarks: bookmarkedTools.length === 0 ? 'No bookmarked tools yet' : 'No matching bookmarks',
  }[tab];
  const EmptyIcon = tab === 'bookmarks' ? Bookmark : Search;

  return (
    <>
      <motion.div
        className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="fixed top-[20%] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-50"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.2 }}
        onKeyDown={handleKeyDown}
      >
        <div className="glass-card border border-border/20 rounded-xl shadow-lg overflow-hidden">
          <div className="flex items-center px-4 py-3 border-b border-border/20">
            <Search className="h-4 w-4 text-muted-foreground mr-2" />
            <input
              type="text"
              aria-label="Search"
              placeholder="Search..."
              className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground"
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setSelectedIndex(0);
              }}
              autoFocus
            />
            <button onClick={onClose} aria-label="Close" className="p-1 rounded-md hover:bg-accent/50 transition-colors">
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          <div className="flex border-b border-border/20">
            {TABS.map(name => (
              <button
                key={name}
                aria-pressed={tab === name}
                className={`flex-1 px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  tab === name ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'
                }`}
                onClick={() => switchTab(name)}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="max-h-[250px] overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                <EmptyIcon className="h-5 w-5 mx-auto mb-2 opacity-50" />
                <p>{emptyMessage}</p>
              </div>
            ) : (
              <ul>
                {items.map((item, index) => (
                  <li key={item.key}>
                    <button
                      data-command-index={index}
                      className={`w-full text-left px-3 py-2 flex items-center gap-2 text-xs transition-colors ${
                        activeIndex === index
                          ? 'bg-primary/20 font-medium border-l-4 border-primary pl-[9px] text-primary rounded-r-md'
                          : ''
                      }`}
                      onClick={() => selectItem(item)}
                      onMouseEnter={() => setSelectedIndex(index)}
                    >
                      {item.icon}
                      <span className="flex-1 min-w-0 truncate">{item.label}</span>
                      {activeIndex === index && <ChevronRight className="h-3 w-3" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="px-3 py-1.5 border-t border-border/20 text-[10px] text-muted-foreground flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span>↑↓ navigate</span>
              <span>↵ select</span>
            </div>
            <span>Tab to switch</span>
          </div>
        </div>
      </motion.div>
    </>
  );
}
