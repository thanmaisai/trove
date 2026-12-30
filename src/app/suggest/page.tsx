import type { Metadata } from 'next';
import { SuggestForm } from '@/components/tool/suggest-form';

export const metadata: Metadata = {
  title: 'Suggest a tool',
  description: 'Tell us about an AI app, an MCP server or a skill that is missing on Trove. It is free.',
  alternates: { canonical: '/suggest' },
};

export default function SuggestPage() {
  return (
    <div className="page">
      <div className="mx-auto max-w-xl">
        <h1 className="headline-large">Suggest a tool</h1>
        <p className="body-large mt-2 mb-8 text-muted">
          Is something good missing? We look at every suggestion before it goes live. Nobody can pay to be listed.
        </p>
        <SuggestForm />
      </div>
    </div>
  );
}
