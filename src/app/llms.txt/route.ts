import { siteUrl } from '@/lib/env';
import { KIND_LIST, KINDS, kindName, priceLabel } from '@/lib/kinds';
import { SITE_DESCRIPTION } from '@/lib/structured-data';
import { listTools } from '@/services/prefetch';
import type { AITool } from '@/types';

/** A plain list for AI assistants, in the format of llmstxt.org. It only has the newest entries, so that it stays short. */
const ENTRIES_PER_KIND = 100;

export const revalidate = 300;

const page = (path: string) => new URL(path, siteUrl).toString();
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

function entry(tool: AITool) {
  const facts = [
    kindName(tool),
    tool.category,
    priceLabel(tool.pricing),
    tool.student_offer && 'Student offer',
    tool.checked_at ? `Checked on ${tool.checked_at.slice(0, 10)}` : 'Not checked against the official page yet',
  ].filter(Boolean);
  const name = oneLine(tool.name).replace(/[[\]]/g, '');
  return `- ${tool.url ? `[${name}](${tool.url})` : name}: ${oneLine(tool.description)} (${facts.join('; ')})`;
}

export async function GET() {
  const lists = await Promise.all(KIND_LIST.map(kind => listTools({ kind }, ENTRIES_PER_KIND)));
  const text = [
    '# Trove',
    `> ${SITE_DESCRIPTION}`,
    'A person approves every entry before it goes live. Nobody can pay to be listed. Prices and setup steps can change, so an entry says when it was last compared with the official page.',
    [
      '## Pages',
      ...KIND_LIST.map(kind => `- [${KINDS[kind].title}](${page(KINDS[kind].path)}): ${KINDS[kind].intro}`),
      `- [Developer favorites](${page('/favorites')}): Picked by the developer of Trove.`,
      `- [Suggest a tool](${page('/suggest')}): For something good that is missing. It is free.`,
      `- [About](${page('/about')}): What Trove is, how it works, and who built it.`,
    ].join('\n'),
    ...KIND_LIST.map((kind, index) => [`## ${KINDS[kind].title}, newest first`, ...lists[index].map(entry)].join('\n')),
  ].join('\n\n');
  return new Response(`${text}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
