/**
 * Extracts the domain from a URL
 */
export function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch (error) {
    // If URL parsing fails, try a simple regex approach
    const match = url.match(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:/\n?]+)/i);
    return match ? match[1] : url;
  }
}

/**
 * Gets the favicon URL for a website using Google's favicon service
 */
export function getFaviconUrl(url: string): string {
  const domain = extractDomain(url);
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

/**
 * Gets the favicon URL for a website using DuckDuckGo's favicon service (alternative)
 */
export function getDuckDuckGoFaviconUrl(url: string): string {
  const domain = extractDomain(url);
  return `https://external-content.duckduckgo.com/ip3/${domain}.ico`;
}

/**
 * Gets the favicon URL for a website using multiple services as fallbacks
 */
export function getFavicon(url: string): string {
  // Try to get the favicon directly from the website first
  const domain = extractDomain(url);
  
  // Use Google's favicon service as it's more reliable and provides higher quality icons
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
}
