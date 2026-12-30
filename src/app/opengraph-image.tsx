import { SHARE_SIZE, shareImage } from '@/lib/share-image';

export const alt = 'Trove, a hand-picked directory of AI apps, MCP servers and skills';
export const size = SHARE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return shareImage('AI apps, MCP servers and skills', 'A hand-picked directory. Free to use.');
}
