import { siteUrl } from '@/lib/env';
import type { AITool } from '@/types';

/** What pages tell search engines in schema.org's words. */

export const SITE_DESCRIPTION =
  'A hand-picked directory of AI apps, MCP servers, prompts and skills. See prices, copy the setup for Claude Code, Cursor and VS Code, and save your favorites for free.';

export const DEVELOPER = {
  '@type': 'Person',
  '@id': new URL('/about#developer', siteUrl).toString(),
  name: 'Thanmai Sai',
  url: new URL('/about', siteUrl).toString(),
  sameAs: ['https://github.com/thanmaisai', 'https://www.linkedin.com/in/thanmaisai/', 'https://medium.com/@thanmaisai'],
};

const SITE = {
  '@type': 'WebSite',
  '@id': new URL('/#website', siteUrl).toString(),
  name: 'Trove',
  url: new URL('/', siteUrl).toString(),
  description: SITE_DESCRIPTION,
  inLanguage: 'en',
};

export const siteData = () => ({ '@context': 'https://schema.org', ...SITE, publisher: DEVELOPER });

export const developerData = () => ({
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  url: DEVELOPER.url,
  name: 'About Trove',
  isPartOf: SITE,
  mainEntity: DEVELOPER,
});

export const listData = ({ title, intro, path }: { title: string; intro: string; path: string }, tools: AITool[]) => ({
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: title,
  description: intro,
  url: new URL(path, siteUrl).toString(),
  isPartOf: SITE,
  mainEntity: {
    '@type': 'ItemList',
    itemListElement: tools.map(({ name, description, url }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      description,
      ...(url && { url }),
    })),
  },
});
