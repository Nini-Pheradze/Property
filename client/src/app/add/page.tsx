'use client';

import { tr } from '@/i18n/core';
import { MailWarning } from 'lucide-react';
import { useResendVerification } from '@/components/auth/VerifyBanner';
import PropertyForm from '@/components/property/PropertyForm';
import RequireAuth from '@/components/RequireAuth';
import { EmptyState } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

/** განცხადების დამატება მხოლოდ დადასტურებული ელ-ფოსტით */
function AddProperty() {
  const { user } = useAuth();
  const { resend, sending } = useResendVerification();

  if (!user?.emailVerified) {
    return (
      <div className="container-page max-w-2xl py-16">
        <EmptyState
          icon={<MailWarning size={30} />}
          title={tr('ჯერ დაადასტურე ელ-ფოსტა')}
          text={tr('განცხადების დასამატებლად გადადი ბმულზე, რომელიც გამოგიგზავნეთ მისამართზე {0}', user?.email)}
          action={
            <button onClick={resend} disabled={sending} className="btn-primary">
              {sending ? tr('იგზავნება...') : tr('ბმულის თავიდან გაგზავნა')}
            </button>
          }
        />
      </div>
    );
  }
  return <PropertyForm />;
}

export default function AddPropertyPage() {
  return (
    <RequireAuth>
      <AddProperty />
    </RequireAuth>
  );
}
