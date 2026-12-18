'use client';

import DashboardShell from '@/components/dashboard/DashboardShell';
import InquiryList from '@/components/dashboard/InquiryList';

export default function SentInquiriesPage() {
  return (
    <DashboardShell>
      <InquiryList mode="sent" />
    </DashboardShell>
  );
}
