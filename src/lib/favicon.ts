/**
 * Extracts the domain from a URL
 */
export function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch {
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
 * This function dynamically fetches favicons from the website's URL
 */
export function getFavicon(url: string): string {
  // For SSR, return a placeholder to avoid hydration mismatches
  if (typeof window === 'undefined') {
    return '/placeholder-icon.svg';
  }

  try {
    // Validate URL and extract domain
    if (!url || typeof url !== 'string') {
      return '/placeholder-icon.svg'; // Return a placeholder if URL is invalid
    }

    const domain = extractDomain(url);
    if (!domain) {
      return '/placeholder-icon.svg'; // Return a placeholder if domain extraction fails
    }

    // Use Clearbit for high-quality logos (best quality)
    // This service dynamically fetches company logos based on domain
    return `https://logo.clearbit.com/${encodeURIComponent(domain)}`;
  } catch (error) {
    console.error('Error getting favicon:', error);
    return '/placeholder-icon.svg'; // Return a placeholder on error
  }
}
