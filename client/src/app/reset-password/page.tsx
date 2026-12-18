import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPassword } from '@/components/auth/AccountPages';
import { PageLoader } from '@/components/ui';

export const metadata: Metadata = { title: 'ახალი პაროლი' };

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ResetPassword />
    </Suspense>
  );
}
