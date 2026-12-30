import type { Metadata } from 'next';
import { KindPage } from '@/components/browse/kind-page';

export const metadata: Metadata = {
  title: 'AI agent skills',
  description: 'Hand-picked agent skills to install in Claude Code, Cursor and other AI apps, with links to where each one comes from.',
  alternates: { canonical: '/skills' },
};

export default function SkillsPage() {
  return <KindPage kind="skill" />;
}
