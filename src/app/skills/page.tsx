import type { Metadata } from 'next';
import { KindPage } from '@/components/browse/kind-page';

export const metadata: Metadata = {
  title: 'AI prompts and skills',
  description: 'Hand-picked AI prompts to copy into ChatGPT, Claude or Gemini, and agent skills to install in Claude Code and other AI apps.',
  alternates: { canonical: '/skills' },
};

export default function SkillsPage() {
  return <KindPage kind="skill" />;
}
