import type { Metadata } from 'next';
import { TextPage } from '@/components/layout/text-page';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'What Trove stores about you, with and without an account.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <TextPage title="Privacy policy">
      <h2>Without an account</h2>
      <p>You can browse without signing in. Your bookmarks and theme are saved in your own browser.</p>
      <h2>With an account</h2>
      <p>
        When you sign in with Google, we store your email address, the basic profile details Google shares, and your
        bookmarks. Tools you saved in this browser move to your account. Supabase hosts this data for us. Cookies keep you
        signed in.
      </p>
      <h2>When you send us something</h2>
      <p>
        Reports and suggestions are stored together with your account, so that nobody can flood us with them. Only the
        developer of Trove reads them.
      </p>
      <h2>Other services</h2>
      <p>
        The sign-in button loads from Google, the picture on the About page from GitHub, and the badges under “Find Trove
        on” from the sites they name. Links to tools open websites that have their own privacy policies.
      </p>
    </TextPage>
  );
}
