import type { Metadata } from 'next';
import { KindPage } from '@/components/browse/kind-page';

export const metadata: Metadata = {
  title: 'AI apps',
  description: 'Hand-picked AI apps for writing, images, video, code and search. Compare prices, find free plans and student offers.',
  alternates: { canonical: '/apps' },
};

export default function AppsPage() {
  return <KindPage kind="app" />;
}
