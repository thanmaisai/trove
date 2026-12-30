import type { IconName } from '@/components/ui/icon';

const ICONS: Record<string, IconName> = {
  Chatbot: 'chat',
  'Image Generation': 'image',
  'Video Generation': 'movie',
  'Content Creation': 'edit_note',
  Productivity: 'bolt',
  Development: 'code',
  Search: 'travel_explore',
  Design: 'palette',
  Data: 'database',
  Browser: 'language',
  Writing: 'edit_note',
  Documents: 'description',
  Learning: 'quick_reference_all',
};

export function categoryIcon(category: string): IconName {
  return ICONS[category] ?? 'category';
}

/** Display name in sentence case, for example "Image generation". */
export function categoryLabel(category: string): string {
  if (category === 'Chatbot') return 'Chatbots';
  return category.charAt(0) + category.slice(1).toLowerCase();
}
