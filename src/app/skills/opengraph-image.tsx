import { SHARE_SIZE, shareImage } from '@/lib/share-image';

export const alt = 'AI agent skills on Trove';
export const size = SHARE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return shareImage('Skills for your AI app', 'Hand-picked, and ready to install.');
}
