'use client';

import DashboardShell from '@/components/dashboard/DashboardShell';
import InquiryList from '@/components/dashboard/InquiryList';

export default function ReceivedInquiriesPage() {
  return (
    <DashboardShell>
      <InquiryList mode="received" />
    </DashboardShell>
  );
}
