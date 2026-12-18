import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ForgotPassword } from '@/components/auth/AccountPages';
import { PageLoader } from '@/components/ui';

export const metadata: Metadata = { title: 'პაროლის აღდგენა' };

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ForgotPassword />
    </Suspense>
  );
}
