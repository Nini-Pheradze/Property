import { Suspense } from 'react';
import { PageLoader } from '@/components/ui';
import AgentProfile from './AgentProfile';

export default function AgentPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AgentProfile />
    </Suspense>
  );
}
