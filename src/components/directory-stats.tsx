'use client';

import { useKindCounts } from '@/hooks/use-ai-tools';
import { KIND_LIST, KINDS } from '@/lib/kinds';
import Link from 'next/link';

// Large numbers have to fit on a card, for example "70K"
const shortNumber = new Intl.NumberFormat('en', { notation: 'compact' });

const TONES = ['primary', 'primary-soft', 'secondary'];

/** Live counts from the directory. Each one leads to its list. */
export function DirectoryStats() {
  const counts = useKindCounts();

  return (
    <ul className="bento">
      {KIND_LIST.map((kind, index) => (
        <li key={kind} className="reveal grid">
          <Link href={KINDS[kind].path} className="bento-card state" data-tone={TONES[index]}>
            <span className="about-number">{counts ? shortNumber.format(counts[kind]) : '–'}</span>{' '}
            <span className="title-large">{KINDS[kind].many}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
