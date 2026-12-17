'use client';

import PropertyForm from '@/components/property/PropertyForm';
import RequireAuth from '@/components/RequireAuth';

export default function AddPropertyPage() {
  return (
    <RequireAuth>
      <PropertyForm />
    </RequireAuth>
  );
}
