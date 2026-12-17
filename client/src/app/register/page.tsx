import type { Metadata } from 'next';
import { Suspense } from 'react';
import AuthForm from '@/components/auth/AuthForm';
import { PageLoader } from '@/components/ui';

export const metadata: Metadata = { title: 'რეგისტრაცია' };

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AuthForm mode="register" />
    </Suspense>
  );
}
