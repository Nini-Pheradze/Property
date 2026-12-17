import { Suspense } from 'react';
import { PageLoader } from '@/components/ui';
import EditProperty from './EditProperty';

export default function EditPropertyPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <EditProperty />
    </Suspense>
  );
}
