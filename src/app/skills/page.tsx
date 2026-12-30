import type { Metadata } from 'next';
import { KindPage } from '@/components/browse/kind-page';

export const metadata: Metadata = {
  title: 'AI prompts and skills',
  description: 'Prompts to copy into any AI app, and skills to install in yours.',
  alternates: { canonical: '/skills' },
};

export default function SkillsPage() {
  return <KindPage kind="skill" />;
}
