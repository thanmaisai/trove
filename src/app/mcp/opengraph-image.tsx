import { SHARE_SIZE, shareImage } from '@/lib/share-image';

export const alt = 'MCP servers on Trove';
export const size = SHARE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return shareImage('MCP servers, ready to set up', 'Copy the setup for Claude Code, Cursor and VS Code.');
}
