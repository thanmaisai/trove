import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { BrandMark } from '@/components/brand-mark';
import { GoogleButton, SignIn } from '@/components/sign-in';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <div className="sign-in">
      <div className="sign-in-card">
        <div>
          <BrandMark className="mb-6" />
          <h1 className="headline-large">Sign in</h1>
          <p className="body-large mt-3">Keep your saved tools on every device.</p>
        </div>
        <div className="grid content-end gap-5">
          {/* SignIn reads the address, which is not known when the page is built */}
          <Suspense fallback={<GoogleButton disabled />}>
            <SignIn />
          </Suspense>
          <p className="text-muted">
            By signing in, you agree to the <Link href="/terms" className="link">Terms of service</Link> and{' '}
            <Link href="/privacy" className="link">Privacy policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
