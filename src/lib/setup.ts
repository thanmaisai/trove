import type { AITool } from '@/types';

export const AI_APPS = ['Claude Code', 'Cursor', 'VS Code'] as const;
export type AiApp = (typeof AI_APPS)[number];

export const TOKEN = 'YOUR_TOKEN';
const RUN = 'Run this in your terminal.';

/** The text that adds an MCP server to an AI app, and where that text goes. */
export function mcpSetup({ slug, address, command, token_url }: AITool, app: AiApp): { text: string; hint: string } {
  const name = slug ?? '';
  const [program, ...args] = (command ?? '').split(' ');
  const server = address ? { url: address } : { command: program, args };

  if (app === 'Claude Code') {
    const header = token_url ? ` --header "Authorization: Bearer ${TOKEN}"` : '';
    return {
      text: address
        ? `claude mcp add --transport http ${name} ${address}${header}`
        : `claude mcp add ${name} -- ${command}`,
      hint: RUN,
    };
  }
  if (app === 'Cursor') {
    const headers = token_url ? { headers: { Authorization: `Bearer ${TOKEN}` } } : {};
    return {
      text: JSON.stringify({ mcpServers: { [name]: { ...server, ...headers } } }, null, 2),
      hint: 'Add this to ~/.cursor/mcp.json.',
    };
  }
  // VS Code signs people in by itself, so it never needs the token
  return { text: `code --add-mcp '${JSON.stringify({ name, ...(address && { type: 'http' }), ...server })}'`, hint: RUN };
}
