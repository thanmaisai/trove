import type { Metadata } from 'next';
import { TextPage } from '@/components/text-page';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy Policy">
      <h2>Without an account</h2>
      <p>You can browse without signing in. Your bookmarks and theme are saved in your own browser.</p>
      <h2>With an account</h2>
      <p>
        When you sign in with Google, we store your email address, the basic profile details Google shares, and your
        bookmarks. Supabase hosts this data for us. Cookies keep you signed in.
      </p>
      <h2>Other services</h2>
      <p>
        Tool logos load from Google and DuckDuckGo, so those services receive your IP address. Links to tools open
        websites that have their own privacy policies.
      </p>
    </TextPage>
  );
}
