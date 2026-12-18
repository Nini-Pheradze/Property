'use client';

import { tr } from '@/i18n/core';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import PropertyForm, { toInput } from '@/components/property/PropertyForm';
import RequireAuth from '@/components/RequireAuth';
import { PageLoader } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import type { PropertyInput } from '@/lib/types';

function EditForm() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [initial, setInitial] = useState<PropertyInput | null>(null);

  useEffect(() => {
    api
      .get(`/properties/${id}`)
      .then((res) => {
        const p = res.data.property;
        if (p.ownerId !== user?.id && user?.role !== 'admin') {
          toast.error(tr('ეს განცხადება შენი არ არის'));
          router.replace('/my-properties');
          return;
        }
        setInitial(toInput(p));
      })
      .catch(() => {
        toast.error(tr('განცხადება ვერ მოიძებნა'));
        router.replace('/my-properties');
      });
  }, [id, user, router]);

  if (!initial) return <PageLoader />;
  return <PropertyForm initial={initial} propertyId={id} />;
}

export default function EditProperty() {
  return (
    <RequireAuth>
      <EditForm />
    </RequireAuth>
  );
}
