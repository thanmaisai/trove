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
          Trove is a hand-picked list of AI tools for writing, images, video, code and everyday work.
        </p>
        <DirectoryStats />
        <p className="body-large text-muted">
          Each entry shows what the tool does, what it costs and where to find it, so you can compare before you sign up
          for anything.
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
