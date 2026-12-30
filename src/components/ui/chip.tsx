'use client';

import { ReactNode, useEffect, useRef } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';

interface ChipProps {
  selected: boolean;
  icon?: IconName;
  onClick: () => void;
  /** The pointer or the focus is on the chip, so a click may follow. */
  onIntent?: () => void;
  children: ReactNode;
}

/** Filter chip. The selected one also shows a check mark, so it does not depend on color. */
export function Chip({ selected, icon, onClick, onIntent, children }: ChipProps) {
  const name = selected ? 'check' : icon;
  return (
    <button type="button" className="chip state" aria-pressed={selected} onClick={onClick} onPointerEnter={onIntent} onFocus={onIntent}>
      {name && <Icon name={name} />}
      {children}
    </button>
  );
}

interface ChipRowProps {
  label: string;
  className?: string;
  children: ReactNode;
}

/** Chips that belong together. Phones show them on one line that scrolls sideways. */
export function ChipRow({ label, className = '', children }: ChipRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const selected = useRef<Element | null>(null);

  // Brings a chip that was selected from somewhere else into view, without moving the page
  useEffect(() => {
    const row = ref.current;
    const chip = row?.querySelector<HTMLElement>('.chip[aria-pressed="true"]') ?? null;
    if (!row || !chip || chip === selected.current) return;
    selected.current = chip;
    row.scrollLeft = chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  });

  return (
    <div ref={ref} className={`chips ${className}`} role="group" aria-label={label}>
      {children}
    </div>
  );
}
