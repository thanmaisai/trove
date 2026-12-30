import type { Metadata } from 'next';
import { KindPage } from '@/components/browse/kind-page';

export const metadata: Metadata = {
  title: 'AI apps',
  description: 'AI apps for writing, images, video, code and search, with their prices and student offers.',
  alternates: { canonical: '/apps' },
};

export default function AppsPage() {
  return <KindPage kind="app" />;
}
