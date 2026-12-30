import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/env';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/apps', '/mcp', '/skills', '/favorites', '/suggest', '/about', '/privacy', '/terms'].map(path => ({ url: new URL(path, siteUrl).toString() }));
}
