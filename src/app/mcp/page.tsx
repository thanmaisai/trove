import type { Metadata } from 'next';
import { KindPage } from '@/components/browse/kind-page';

export const metadata: Metadata = {
  title: 'MCP servers with setup for Claude Code, Cursor and VS Code',
  description: 'Hand-picked MCP servers that connect your AI app to GitHub, Notion, Figma and more. Copy the setup for Claude Code, Cursor and VS Code.',
  alternates: { canonical: '/mcp' },
};

export default function McpPage() {
  return <KindPage kind="mcp" />;
}
