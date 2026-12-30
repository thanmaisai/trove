'use client';

import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';

// A longer list gets a field to search it
const SEARCH_FROM = 12;

interface Option {
  value: string;
  label: string;
  icon?: IconName;
}

interface ChipMenuProps {
  /** What is chosen here, for example "Category". */
  label: string;
  icon?: IconName;
  /** The first one is the choice that filters nothing. */
  options: Option[];
  value: string;
  onSelect: (value: string) => void;
  /** The pointer or the focus is on an option, so a click may follow. */
  onIntent?: (value: string) => void;
}

/** Chip that opens a list to choose one thing from. Phones show the list at the bottom of the screen. */
export function ChipMenu({ label, icon, options, value, onSelect, onIntent }: ChipMenuProps) {
  const id = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const [words, setWords] = useState('');
  const chosen = options.find(option => option.value === value);
  const isSelected = chosen !== undefined && chosen !== options[0];
  const search = words.trim().toLowerCase();
  const shown = options.filter(option => option.label.toLowerCase().includes(search));

  const moveFocus = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = [...menuRef.current!.querySelectorAll<HTMLElement>('input, button')];
    const step = event.key === 'ArrowDown' ? 1 : -1;
    event.preventDefault();
    items.at((items.indexOf(document.activeElement as HTMLElement) + step) % items.length)?.focus();
  };

  return (
    <>
      <button type="button" className="chip chip-menu state" data-selected={isSelected} popoverTarget={id}>
        {icon && <Icon name={icon} />}
        {isSelected ? (
          <>
            <span className="sr-only">{label}: </span>
            {chosen.label}
          </>
        ) : (
          label
        )}
        <Icon name="arrow_drop_down" />
      </button>
      <div
        ref={menuRef}
        id={id}
        popover="auto"
        role="group"
        aria-label={label}
        className="menu overlay"
        onKeyDown={moveFocus}
        onToggle={event => {
          if (event.newState === 'closed') setWords('');
          // On a phone the keyboard would cover the list
          else if (window.matchMedia('(hover: hover)').matches) {
            const menu = menuRef.current;
            (menu?.querySelector('input') ?? menu?.querySelector<HTMLElement>('[aria-pressed="true"]'))?.focus();
          }
        }}
      >
        {options.length > SEARCH_FROM && (
          <div className="menu-search">
            <Icon name="search" />
            <input
              type="search"
              placeholder={`Find a ${label.toLowerCase()}`}
              aria-label={`Find a ${label.toLowerCase()}`}
              value={words}
              onChange={event => setWords(event.target.value)}
            />
          </div>
        )}
        {shown.map(option => (
          <button
            key={option.value}
            type="button"
            className="menu-item state"
            aria-pressed={option === (chosen ?? options[0])}
            onPointerEnter={() => onIntent?.(option.value)}
            onFocus={() => onIntent?.(option.value)}
            onClick={() => {
              menuRef.current?.hidePopover();
              onSelect(option.value);
            }}
          >
            {option.icon && <Icon name={option.icon} />}
            <span className="truncate">{option.label}</span>
            <Icon name="check" className="menu-check" />
          </button>
        ))}
        {shown.length === 0 && <p className="px-4 py-3 text-muted">Nothing matches.</p>}
      </div>
    </>
  );
}
