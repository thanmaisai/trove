import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { IconName } from '@/components/icon';
import { MotionStage } from '@/components/motion-stage';
import { ShapeIcon, type ShapeName, type Tone } from '@/components/shape-icon';

export const metadata: Metadata = { title: 'Page not found' };

/** Icon, shape, color, place in percent, and size in pixels. */
const LOST: [IconName, ShapeName, Tone, number, number, number][] = [
  ['explore', 'sun', 'strong', 50, 13, 104],
  ['map', 'clover', 'sky', 14, 14, 92],
  ['question_mark', 'flower', 'soft', 32, 20, 60],
  ['extension', 'cookie', 'grey', 71, 20, 72],
  ['bookmark', 'flower', 'strong', 88, 12, 84],
  ['chat', 'cookie', 'soft', 7, 42, 100],
  ['key', 'sun', 'grey', 18, 62, 64],
  ['image', 'clover', 'sky', 93, 41, 96],
  ['code', 'flower', 'grey', 82, 60, 68],
  ['school', 'sun', 'sky', 11, 86, 96],
  ['smart_toy', 'cookie', 'strong', 30, 82, 88],
  ['near_me', 'clover', 'grey', 50, 90, 64],
  ['palette', 'flower', 'soft', 69, 83, 92],
  ['star', 'sun', 'soft', 88, 87, 76],
];

export default function NotFound() {
  return (
    <MotionStage className="lost" followPointer>
      <div className="absolute inset-0" aria-hidden="true">
        {LOST.map(([icon, shape, tone, x, y, size], index) => (
          <div
            key={icon}
            className="lost-item"
            data-side={y > 25 && y < 75}
            style={
              {
                '--x': `${x}%`,
                '--y': `${y}%`,
                '--size': `${size}px`,
                // Bigger ones look closer, so they move further
                '--depth': -size / 3,
                '--i': index,
                '--time': `${5 + (index % 4)}s`,
                '--wait': `${-index * 1.3}s`,
              } as CSSProperties
            }
          >
            <div className="lost-pop">
              <div className="drift loop">
                <ShapeIcon icon={icon} shape={shape} tone={tone} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="lost-text">
        <h1 className="lost-title">Looks like someone lost their way</h1>
        <p className="body-large mt-4 mb-8 text-muted">
          This page doesn’t exist, or it moved. These icons are looking for it too.
        </p>
        <Link href="/" className="btn btn-filled state">Go home</Link>
      </div>
    </MotionStage>
  );
}
