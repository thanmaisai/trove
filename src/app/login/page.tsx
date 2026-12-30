import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SignInPage } from '@/components/layout/sign-in';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <div className="sign-in">
      {/* The content reads the address, which is not known when the page is built */}
      <Suspense fallback={<div className="sign-in-card min-h-64" />}>
        <SignInPage />
      </Suspense>
    </div>
  );
}
