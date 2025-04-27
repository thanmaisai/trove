/**
 * Safely extracts the domain from a URL
 */
export function extractDomain(url: string): string {
  if (!url) return '';

  try {
    // Ensure URL has protocol
    const urlWithProtocol = url.startsWith('http') ? url : `https://${url}`;
    const urlObj = new URL(urlWithProtocol);
    return urlObj.hostname;
  } catch {
    // If URL parsing fails, try a simple regex approach
    const match = url.match(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:/\n?]+)/i);
    return match ? match[1] : '';
  }
}

/**
 * Returns a Clearbit logo URL for the given domain
 */
export function getFaviconUrl(domain: string): string {
  if (!domain) return '/placeholder-icon.svg';
  return `https://logo.clearbit.com/${encodeURIComponent(domain)}`;
}

/**
 * Returns a Google favicon URL as fallback
 */
export function getGoogleFaviconUrl(domain: string): string {
  if (!domain) return '/placeholder-icon.svg';
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

/**
 * Returns a DuckDuckGo favicon URL as second fallback
 */
export function getDuckDuckGoFaviconUrl(domain: string): string {
  if (!domain) return '/placeholder-icon.svg';
  return `https://external-content.duckduckgo.com/ip3/${domain}.ico`;
}

/**
 * Gets the best available favicon URL for a website
 */
export function getBestFaviconUrl(url: string): string {
  if (!url) return '/placeholder-icon.svg';

  try {
    const domain = extractDomain(url);
    if (!domain) return '/placeholder-icon.svg';

    return getFaviconUrl(domain);
  } catch {
    return '/placeholder-icon.svg';
  }
}
