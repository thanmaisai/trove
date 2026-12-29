import type { NextRequest } from 'next/server';
import { getDuckDuckGoFaviconUrl, getFaviconUrl } from '@/lib/favicon';

const DOMAIN = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const ONE_DAY = 60 * 60 * 24;

function image(body: ArrayBuffer | string, type: string, maxAge: number) {
  return new Response(body, {
    headers: {
      'Content-Type': type,
      'Cache-Control': `public, max-age=${maxAge}, s-maxage=${maxAge}`,
      // An icon opened directly must not be able to run scripts on this site
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}

/**
 * Serves a site's logo. Always answers with an image, because browsers log a
 * console error for each icon that is missing.
 */
export async function GET(request: NextRequest) {
  const domain = request.nextUrl.searchParams.get('domain') ?? '';
  if (!DOMAIN.test(domain)) return new Response('Invalid domain', { status: 400 });

  for (const url of [getFaviconUrl(domain), getDuckDuckGoFaviconUrl(domain)]) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(4000), next: { revalidate: ONE_DAY } });
      const type = response.headers.get('content-type') ?? '';
      if (response.ok && type.startsWith('image/')) return image(await response.arrayBuffer(), type, ONE_DAY * 7);
    } catch {
      // Try the next service
    }
  }

  const letter = domain.replace(/^www\./, '').charAt(0).toUpperCase();
  return image(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#6d28d9"/><text x="32" y="44" font-family="sans-serif" font-size="34" font-weight="700" text-anchor="middle" fill="#fff">${letter}</text></svg>`,
    'image/svg+xml',
    ONE_DAY
  );
}
