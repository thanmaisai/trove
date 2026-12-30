import { ImageResponse } from 'next/og';
import { GEM, SHAPE } from '@/components/ui/brand-mark';
import { siteUrl } from '@/lib/env';

/** The picture that shows when somebody shares a link. Each page has an opengraph-image.tsx that calls this. */
export const SHARE_SIZE = { width: 1200, height: 630 };

const FOOTER = new URL(siteUrl).host;

/** Google Fonts sends only the letters that are asked for, so the file stays small. */
async function loadFont(weight: 400 | 500, text: string) {
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@${weight}&text=${encodeURIComponent(text)}`
  ).then(response => response.text());
  const url = css.match(/src: url\((.+?)\) format\('truetype'\)/)?.[1];
  if (!url) throw new Error('No font file');
  const data = await fetch(url).then(response => response.arrayBuffer());
  return { name: 'Google Sans Flex', data, weight, style: 'normal' as const };
}

function Mark({ size, shape, gem }: { size: number; shape: string; gem: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <path d={SHAPE} fill={shape} />
      <path d={GEM} fill={gem} transform="translate(22 78) scale(.0583)" />
    </svg>
  );
}

export async function shareImage(title: string, text: string) {
  // The default font of ImageResponse steps in when Google Fonts cannot be reached
  const letters = `Trove${title}${text}${FOOTER}`;
  const fonts = await Promise.all([loadFont(400, letters), loadFont(500, letters)]).catch(() => undefined);

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          background: '#f0f4f9',
          color: '#1f1f1f',
          fontFamily: 'Google Sans Flex',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', position: 'absolute', right: -150, top: 15 }}>
          <Mark size={600} shape="#0b57d0" gem="#ffffff" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, width: 800 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 40, fontWeight: 500 }}>
            <Mark size={64} shape="#0b57d0" gem="#ffffff" />
            Trove
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ display: 'flex', fontSize: 76, fontWeight: 500, lineHeight: 1.1, letterSpacing: -1.5 }}>{title}</div>
            <div style={{ display: 'flex', fontSize: 32, lineHeight: 1.4, color: '#444746' }}>{text}</div>
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#0b57d0', fontWeight: 500 }}>{FOOTER}</div>
        </div>
      </div>
    ),
    { ...SHARE_SIZE, fonts }
  );
}
