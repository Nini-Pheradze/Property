import { Suspense } from 'react';
import { PageLoader } from '@/components/ui';
import PaymentsView from './PaymentsView';

export default function PaymentsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PaymentsView />
    </Suspense>
  );
}
