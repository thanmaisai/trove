import { SHARE_SIZE, shareImage } from '@/lib/share-image';

export const alt = 'About Trove';
export const size = SHARE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return shareImage('The AI tools worth keeping', 'What Trove is, how it works, and who built it.');
}
