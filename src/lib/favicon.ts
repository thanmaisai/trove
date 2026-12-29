export const PLACEHOLDER_ICON = '/placeholder-icon.svg';

/** Safely extracts the domain from a URL. Returns '' when there is none. */
export function extractDomain(url: string): string {
  if (!url) return '';

  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname;
  } catch {
    return '';
  }
}

/** Primary icon source. */
export function getFaviconUrl(domain: string): string {
  if (!domain) return PLACEHOLDER_ICON;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

/** Fallback icon source. */
export function getDuckDuckGoFaviconUrl(domain: string): string {
  if (!domain) return PLACEHOLDER_ICON;
  return `https://external-content.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`;
}
