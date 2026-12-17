import type { Metadata } from 'next';
import { Suspense } from 'react';
import PropertiesView from '@/components/property/PropertiesView';
import { PageLoader } from '@/components/ui';

export const metadata: Metadata = { title: 'განცხადებები' };

// useSearchParams-ს Suspense სჭირდება (Next.js 16)
export default function PropertiesPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PropertiesView />
    </Suspense>
  );
}
