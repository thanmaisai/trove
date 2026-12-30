import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/ui/brand-mark';
import { MotionStage } from '@/components/ui/motion-stage';
import { ToolLogo } from '@/components/tool/tool-logo';
import { aiTools } from '@/data/tools';

export const metadata: Metadata = { title: 'Page not found' };

/** Tools that fell out of their orbit: name, place in percent, size in pixels, and tilt in degrees. */
const LOST: [string, number, number, number, number][] = [
  ['ChatGPT', 13, 17, 88, -12],
  ['Anthropic Claude', 88, 15, 92, 10],
  ['Gemini', 7, 47, 72, 14],
  ['Perplexity AI', 94, 48, 68, -10],
  ['Hugging Face', 15, 80, 92, 8],
  ['Midjourney', 85, 81, 88, -14],
  ['GitHub Copilot', 31, 9, 56, 12],
  ['Notion AI', 66, 7, 60, -8],
  ['Runway', 33, 92, 60, -10],
  ['Eleven Labs', 67, 93, 56, 12],
  ['Grammarly', 27, 71, 44, -16],
  ['Gamma', 74, 71, 44, 16],
  ['Replicate', 22, 34, 40, 18],
  ['Firefly', 79, 33, 40, -18],
];

const style = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

export default function NotFound() {
  return (
    <MotionStage className="lost" followPointer>
      <div className="lost-sky" aria-hidden="true">
        {LOST.map(([name, x, y, size, tilt], index) => {
          const tool = aiTools.find(entry => entry.name === name);
          return (
            tool && (
              <div
                key={name}
                className="lost-item"
                data-side={y > 20 && y < 78}
                style={style({
                  '--x': x,
                  '--y': y,
                  '--size': `${size}px`,
                  '--tilt': `${tilt}deg`,
                  // Bigger ones look closer, so they move further and stand out more
                  '--depth': -size / 3,
                  '--fade': size < 50 ? 0.6 : 1,
                  '--i': index,
                  '--time': `${6 + (index % 5)}s`,
                  '--wait': `${-index * 1.7}s`,
                })}
              >
                <div className="lost-fling">
                  <div className="float-x loop">
                    <div className="float-y loop">
                      <ToolLogo tool={tool} eager />
                    </div>
                  </div>
                </div>
              </div>
            )
          );
        })}
      </div>
      <div className="lost-text">
        <div className="lost-code" aria-hidden="true">
          <span className="rise" style={style({ '--i': 3 })}>4</span>
          <span className="lost-gem">
            <span className="lost-rings">
              <span className="orbit-path spin loop inset-0" style={style({ '--spin': '140s' })} />
              <span className="orbit-path spin loop reverse inset-[18%]" style={style({ '--spin': '90s' })} />
            </span>
            <BrandMark />
          </span>
          <span className="rise" style={style({ '--i': 3 })}>4</span>
        </div>
        <h1 className="lost-title rise" style={style({ '--i': 6 })}>Looks like someone lost their way</h1>
        <p className="rise body-large mt-3 mb-7 text-muted" style={style({ '--i': 8 })}>
          This page doesn’t exist, or it moved. Even the tools fell out of orbit.
        </p>
        <div className="rise" style={style({ '--i': 10 })}>
          <Link href="/" className="btn btn-filled state">Go home</Link>
        </div>
      </div>
    </MotionStage>
  );
}
