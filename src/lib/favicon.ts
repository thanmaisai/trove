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
 * Gets the base URL from a full URL
 */
export function getBaseUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    return `${urlObj.protocol}//${urlObj.hostname}`;
  } catch {
    // If URL parsing fails, try to construct a base URL
    if (url.startsWith('http')) {
      const parts = url.split('/');
      if (parts.length >= 3) {
        return `${parts[0]}//${parts[2]}`;
      }
    }
    return url;
  }
}

/**
 * Fetches the HTML of a website and extracts favicon URLs
 * This function directly gets the favicon links from the website's HTML
 */
export async function fetchDirectFavicon(url: string): Promise<string | null> {
  try {
    // Normalize URL
    if (!url.startsWith('http')) {
      url = `https://${url}`;
    }

    const baseUrl = getBaseUrl(url);

    // Common favicon paths to try if no icons are found in HTML
    const commonFaviconPaths = [
      '/favicon.ico',
      '/favicon.png',
      '/apple-touch-icon.png',
      '/apple-touch-icon-precomposed.png',
      '/apple-touch-icon-120x120.png',
      '/apple-touch-icon-120x120-precomposed.png',
      '/apple-touch-icon-152x152.png',
      '/apple-touch-icon-152x152-precomposed.png',
      '/apple-touch-icon-180x180.png',
      '/apple-touch-icon-180x180-precomposed.png'
    ];

    // Try to fetch the HTML
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; FaviconBot/1.0)'
      },
      // Set a timeout to avoid hanging requests
      signal: AbortSignal.timeout(5000)
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch HTML: ${response.status}`);
    }

    const html = await response.text();

    // Look for favicon links in the HTML
    // Priority: apple-touch-icon > icon > shortcut icon > favicon.ico
    const iconRegexes = [
      /<link[^>]*rel=["']apple-touch-icon["'][^>]*href=["']([^"']+)["'][^>]*>/i,
      /<link[^>]*rel=["']apple-touch-icon-precomposed["'][^>]*href=["']([^"']+)["'][^>]*>/i,
      /<link[^>]*rel=["']icon["'][^>]*href=["']([^"']+)["'][^>]*>/i,
      /<link[^>]*rel=["']shortcut icon["'][^>]*href=["']([^"']+)["'][^>]*>/i,
      /<link[^>]*href=["']([^"']+\.ico)["'][^>]*>/i
    ];

    for (const regex of iconRegexes) {
      const match = html.match(regex);
      if (match && match[1]) {
        let iconUrl = match[1];

        // Resolve relative URLs
        if (iconUrl.startsWith('/')) {
          iconUrl = `${baseUrl}${iconUrl}`;
        } else if (!iconUrl.startsWith('http')) {
          iconUrl = `${baseUrl}/${iconUrl}`;
        }

        return iconUrl;
      }
    }

    // If no icon found in HTML, try common favicon paths
    for (const path of commonFaviconPaths) {
      try {
        const faviconUrl = `${baseUrl}${path}`;
        const faviconResponse = await fetch(faviconUrl, {
          method: 'HEAD',
          signal: AbortSignal.timeout(2000)
        });

        if (faviconResponse.ok) {
          return faviconUrl;
        }
      } catch (error) {
        // Continue to next path
      }
    }

    // If all attempts fail, return null
    return null;
  } catch (error) {
    console.error('Error fetching direct favicon:', error);
    return null;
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

    // Check for exact favicons first (from our manually curated list)
    const { getExactFavicon } = require('./exact-favicons');
    const exactFavicon = getExactFavicon(domain);
    if (exactFavicon) {
      return exactFavicon;
    }

    // Use Clearbit for high-quality logos (best quality)
    // This service dynamically fetches company logos based on domain
    return `https://logo.clearbit.com/${encodeURIComponent(domain)}`;
  } catch (error) {
    console.error('Error getting favicon:', error);
    return '/placeholder-icon.svg'; // Return a placeholder on error
  }
}
