import { SHARE_SIZE, shareImage } from '@/lib/share-image';

export const alt = 'AI apps on Trove';
export const size = SHARE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return shareImage('AI apps worth using', 'Writing, images, video, code and search, with prices and student offers.');
}
