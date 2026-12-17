import { Suspense } from 'react';
import PropertyDetail from '@/components/property/PropertyDetail';
import { PageLoader } from '@/components/ui';

export default function PropertyPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PropertyDetail />
    </Suspense>
  );
}
