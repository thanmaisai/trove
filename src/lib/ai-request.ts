import { kindName } from '@/lib/kinds';
import type { AdminTool } from '@/types';

const FIELDS = `- All: category, tags, features, favicon (address of a logo, or of the website whose icon to use)
- App: pricing (Free, Freemium or Paid), price_note, student_offer
- MCP server: author, slug, then either address (runs online) or command (runs on the computer), sign_in, token_url
- Skill to install: author, command`;

/** A request to paste into an AI agent that can reach the database. It names every entry that needs details. */
export function aiRequest(tools: AdminTool[]): string {
  const entries = tools.map(tool =>
    [
      `- ${tool.name} (${kindName(tool)})`,
      `  id: ${tool.id}`,
      tool.url && `  link: ${tool.url}`,
      tool.update?.note && `  missing: ${tool.update.note}`,
    ]
      .filter(Boolean)
      .join('\n')
  );

  return `Complete these entries of the Trove directory. They are rows of public.ai_tools in its Supabase database, and public.ai_tool_updates lists the ones that still need details.

For each entry:
1. Read its official page. Use nothing else as a source, and leave a field empty if the page does not say it.
2. Fill in the empty fields of its row in ai_tools. Keep the name, the link and is_favorite as they are.
3. Set source_url to the page you read and checked_at to today's date.
4. Delete its row in ai_tool_updates.

Fields by type:
${FIELDS}

Show me the changes before you save them.

Entries:
${entries.join('\n')}`;
}
