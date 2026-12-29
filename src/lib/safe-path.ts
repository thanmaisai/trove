/** Returns the path only if it stays on this site. '//evil.com' and '/\evil.com' do not. */
export function safePath(path: string | null | undefined): string {
  if (!path || !path.startsWith('/')) return '/';
  const base = 'http://internal.invalid';
  try {
    const url = new URL(path, base);
    return url.origin === base ? url.pathname + url.search + url.hash : '/';
  } catch {
    return '/';
  }
}
