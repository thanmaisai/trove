import type { Metadata } from 'next';
import Link from 'next/link';
import { DirectoryStats } from '@/components/directory-stats';

export const metadata: Metadata = { title: 'About' };

export default function AboutPage() {
  return (
    <div className="page">
      <div className="grid gap-5 max-w-2xl">
        <h1 className="headline-large">About Trove</h1>
        <p className="body-large text-muted">
          Trove is a hand-picked list of AI apps, MCP servers that connect them to your own tools, and prompts and skills
          that teach them a new job.
        </p>
        <DirectoryStats />
        <p className="body-large text-muted">
          Each entry shows what it does and where it comes from. Prices and setup steps carry the day we compared them with
          the official page. If we have not done that yet, the entry says so.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/privacy" className="btn btn-outlined state">Privacy policy</Link>
          <Link href="/terms" className="btn btn-outlined state">Terms of service</Link>
          <a
            href="https://github.com/thanmaisai/aura"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outlined state"
          >
            GitHub
          </a>
        </div>
      </div>
    </div>
  );
}
