'use client';

import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/icon';
import { ToolLogo } from '@/components/tool-logo';
import { useDetails } from '@/context/details-context';
import { useKindCounts, useToolSearch } from '@/hooks/use-ai-tools';
import { categoryLabel } from '@/lib/categories';
import { countLabel, kindName, KINDS } from '@/lib/kinds';
import type { Kind } from '@/types';

const RESULT_LIMIT = 8;
const DEBOUNCE_MS = 150;

let shouldFocusOnArrival = false;

/** Focuses the search box as soon as the home page shows. */
export function focusSearchOnArrival() {
  shouldFocusOnArrival = true;
}

interface Suggestion {
  key: string;
  icon: IconName;
  label: string;
  detail?: string;
  select: () => void;
}

interface SearchBoxProps {
  /** Looks through one kind only. */
  kind?: Kind;
  /** The search the list is filtered by. */
  search: string;
  onSearch: (search: string) => void;
  /** Places to go, shown until something is typed. */
  suggestions: Suggestion[];
}

/** Search bar that opens into a list of suggestions, or of matching entries while typing. Goes inside a search element. */
export function SearchBox({ kind, search, onSearch, suggestions }: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isCancelled = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const [value, setValue] = useState(search);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Follow changes from outside, such as the Back button or a tag
  const [lastSearch, setLastSearch] = useState(search);
  if (search !== lastSearch) {
    setLastSearch(search);
    setValue(search);
  }

  const query = value.trim();
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const counts = useKindCounts();
  const { data: results, isError } = useToolSearch(isOpen ? debouncedQuery : '', RESULT_LIMIT, kind);
  const { openDetails } = useDetails();
  const tools = query ? (results?.tools ?? []) : [];

  useEffect(() => {
    if (shouldFocusOnArrival) {
      shouldFocusOnArrival = false;
      inputRef.current?.focus();
    }
    const focusSearch = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  const close = () => inputRef.current?.blur();
  const cancel = () => {
    isCancelled.current = true;
    close();
  };

  const handleBlur = () => {
    setIsOpen(false);
    setActiveIndex(-1);
    if (isCancelled.current) setValue(search);
    else if (query !== search) onSearch(query);
    isCancelled.current = false;
  };

  const options = query
    ? tools.map(tool => ({
        key: tool.id,
        icon: <ToolLogo tool={tool} size="small" />,
        label: tool.name,
        detail: kind ? categoryLabel(tool.category) : kindName(tool),
        select: () => openDetails(tool),
      }))
    : suggestions.map(({ icon, detail = '', ...suggestion }) => ({
        ...suggestion,
        icon: <Icon name={icon} />,
        detail,
      }));

  const placeholder = !kind
    ? 'Search apps, MCP servers and skills'
    : `Search ${counts ? countLabel(kind, counts[kind]) : KINDS[kind].many}`;

  const choose = (index: number) => {
    // Closing first keeps focus from returning to the search box when the details close
    close();
    options[index].select();
  };

  const moveTo = (index: number) => {
    if (options.length === 0) return;
    const next = (index + options.length) % options.length;
    setActiveIndex(next);
    document.getElementById(`search-option-${next}`)?.scrollIntoView({ block: 'nearest' });
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Enter also confirms text from an input method, such as Japanese or Chinese
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown') moveTo(activeIndex + 1);
    else if (event.key === 'ArrowUp') moveTo(activeIndex < 0 ? -1 : activeIndex - 1);
    else if (event.key === 'Enter' && options[activeIndex]) choose(activeIndex);
    else if (event.key === 'Enter') close();
    else if (event.key === 'Escape') cancel();
    else return;
    event.preventDefault();
  };

  const isWaiting = query !== debouncedQuery || !results;
  const emptyMessage = isError
    ? 'Search is not available right now.'
    : isWaiting
      ? 'Searching…'
      : `Nothing matches “${query}”.`;

  return (
    <div className="search-slot">
      <div className="search" data-open={isOpen}>
        <div className="search-bar" onClick={() => inputRef.current?.focus()}>
          <button
            type="button"
            className="icon-btn search-back state"
            aria-label="Close search"
            onMouseDown={event => event.preventDefault()}
            onClick={event => {
              event.stopPropagation();
              cancel();
            }}
          >
            <Icon name="arrow_back" />
          </button>
          <Icon name="search" className="search-icon" />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            role="combobox"
            aria-label={kind ? `Search ${KINDS[kind].many}` : 'Search Trove'}
            aria-expanded={isOpen}
            aria-controls="search-results"
            aria-autocomplete="list"
            aria-activedescendant={activeIndex >= 0 ? `search-option-${activeIndex}` : undefined}
            placeholder={placeholder}
            value={value}
            onChange={event => {
              setValue(event.target.value);
              setActiveIndex(-1);
            }}
            onFocus={() => setIsOpen(true)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
          />
          {value && (
            <button
              type="button"
              className="icon-btn state"
              aria-label="Clear search"
              onMouseDown={event => event.preventDefault()}
              onClick={() => {
                setValue('');
                setActiveIndex(-1);
                if (search) onSearch('');
              }}
            >
              <Icon name="close" />
            </button>
          )}
        </div>

        <div className="search-results" hidden={!isOpen}>
          {query && options.length === 0 && (
            <p className="body-large p-4 text-muted" role="status">{emptyMessage}</p>
          )}
          <ul id="search-results" role="listbox" aria-label={query ? 'Results' : 'Suggestions'}>
            {options.map((option, index) => (
              <li
                key={option.key}
                id={`search-option-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className="list-row state cursor-pointer"
                // Keeps focus in the input, so the list stays open until the click lands
                onMouseDown={event => event.preventDefault()}
                onClick={() => choose(index)}
              >
                {option.icon}
                <span className="min-w-0">
                  <span className="body-large block truncate">{option.label}</span>
                  {option.detail && <span className="block truncate text-muted">{option.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
