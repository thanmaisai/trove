import { SHARE_SIZE, shareImage } from '@/lib/share-image';

export const alt = 'AI prompts and skills on Trove';
export const size = SHARE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return shareImage('Prompts and skills for your AI app', 'Prompts to copy, and skills to install.');
}
