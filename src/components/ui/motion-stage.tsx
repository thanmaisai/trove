'use client';

import { type PointerEvent, type ReactNode, useState } from 'react';
import { Icon } from '@/components/ui/icon';

interface MotionStageProps {
  className?: string;
  /** Sets --px and --py from -1 to 1, so that things inside can follow the pointer. */
  followPointer?: boolean;
  children: ReactNode;
}

/** Holds endless motion, and a button to pause it. */
export function MotionStage({ className = '', followPointer = false, children }: MotionStageProps) {
  const [isPaused, setIsPaused] = useState(false);

  const follow = ({ currentTarget, clientX, clientY, pointerType }: PointerEvent<HTMLElement>) => {
    if (isPaused || pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = currentTarget.getBoundingClientRect();
    currentTarget.style.setProperty('--px', String(((clientX - box.left) / box.width) * 2 - 1));
    currentTarget.style.setProperty('--py', String(((clientY - box.top) / box.height) * 2 - 1));
  };

  return (
    <section
      className={`motion-stage ${className}`}
      data-paused={isPaused}
      onPointerMove={followPointer ? follow : undefined}
    >
      {children}
      <button
        type="button"
        className="icon-btn state motion-toggle"
        onClick={() => setIsPaused(!isPaused)}
        aria-label={isPaused ? 'Play animation' : 'Pause animation'}
      >
        <Icon name={isPaused ? 'play_arrow' : 'pause'} />
      </button>
    </section>
  );
}
