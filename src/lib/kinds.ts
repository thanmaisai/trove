import type { IconName } from '@/components/icon';
import type { AITool, Kind } from '@/types';

interface KindInfo {
  path: string;
  /** Short name for the navigation. */
  label: string;
  title: string;
  one: string;
  many: string;
  intro: string;
  icon: IconName;
  activeIcon: IconName;
}

export const KINDS: Record<Kind, KindInfo> = {
  app: {
    path: '/apps',
    label: 'Apps',
    title: 'Apps',
    one: 'app',
    many: 'apps',
    intro: 'Ready to use in your browser or on your phone.',
    icon: 'apps',
    activeIcon: 'apps-fill',
  },
  mcp: {
    path: '/mcp',
    label: 'MCP',
    title: 'MCP servers',
    one: 'MCP server',
    many: 'MCP servers',
    intro: 'Connect your AI app to the tools and data you already use.',
    icon: 'extension',
    activeIcon: 'extension-fill',
  },
  skill: {
    path: '/skills',
    label: 'Skills',
    title: 'Skills',
    one: 'skill',
    many: 'skills',
    intro: 'Prompts to copy, and skills that teach your AI app a new job.',
    icon: 'school',
    activeIcon: 'school-fill',
  },
  site: {
    path: '/favorites',
    label: 'Websites',
    title: 'Websites',
    one: 'website',
    many: 'websites',
    intro: 'Anything else on the web.',
    icon: 'language',
    activeIcon: 'language',
  },
};

export const ALL_KINDS = Object.keys(KINDS) as Kind[];
/** The kinds that make up the directory. Websites stay out of it. */
export const KIND_LIST: Kind[] = ALL_KINDS.filter(kind => kind !== 'site');

export function countLabel(kind: Kind, count: number): string {
  return `${count} ${count === 1 ? KINDS[kind].one : KINDS[kind].many}`;
}

/** What an entry is, for lists that mix kinds. */
export function kindName(tool: Pick<AITool, 'kind' | 'format'>): string {
  if (tool.kind === 'app') return 'App';
  if (tool.kind === 'mcp') return 'MCP server';
  if (tool.kind === 'site') return 'Website';
  return tool.format ?? 'Skill';
}

const PRICES: Record<string, string> = { Freemium: 'Free plan', 'Free/Self-hosted': 'Free' };

export function priceLabel(pricing?: string | null): string {
  return PRICES[pricing ?? ''] ?? pricing ?? '';
}

/** Every stored price that shows as this label. */
export function pricesWithLabel(label: string): string[] {
  return [label, ...Object.keys(PRICES).filter(price => PRICES[price] === label)];
}

/** The fields that filters look at. */
export type Facet = Pick<AITool, 'category' | 'pricing' | 'student_offer' | 'address' | 'command' | 'sign_in' | 'format'>;

export interface Filter {
  /** Name and value in the page address, so a filtered list can be shared. */
  param: string;
  value: string;
  label: string;
  matches: (tool: Facet) => boolean;
}

const price = (label: string): Filter => ({
  param: 'price',
  value: label,
  label,
  matches: tool => priceLabel(tool.pricing) === label,
});

/** Filters with the same param replace each other. aiToolsService.ts has the database side of each one. */
export const FILTERS: Record<Kind, Filter[]> = {
  app: [
    price('Free'),
    price('Free plan'),
    price('Paid'),
    { param: 'student', value: 'yes', label: 'Student offer', matches: tool => !!tool.student_offer },
  ],
  mcp: [
    { param: 'runs', value: 'online', label: 'Online', matches: tool => !!tool.address },
    { param: 'runs', value: 'local', label: 'On your computer', matches: tool => !!tool.command },
    { param: 'account', value: 'none', label: 'No account needed', matches: tool => !tool.sign_in && !!(tool.address || tool.command) },
  ],
  skill: [
    { param: 'format', value: 'Prompt', label: 'Prompts', matches: tool => tool.format === 'Prompt' },
    { param: 'format', value: 'Skill', label: 'Installable', matches: tool => tool.format === 'Skill' },
  ],
  site: [],
};
