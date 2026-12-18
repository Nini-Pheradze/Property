import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerifyEmail } from '@/components/auth/AccountPages';
import { PageLoader } from '@/components/ui';

export const metadata: Metadata = { title: 'ელ-ფოსტის დადასტურება' };

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <VerifyEmail />
    </Suspense>
  );
}
