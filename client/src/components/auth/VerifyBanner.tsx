'use client';

import { translateServerMessage, tr } from '@/i18n/core';
import { MailWarning } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';

/** ზოლი header-ის ქვეშ, სანამ მომხმარებელი ელ-ფოსტას არ დაადასტურებს */
export function useResendVerification() {
  const [sending, setSending] = useState(false);
  const resend = async () => {
    setSending(true);
    try {
      const res = await api.post<{ message: string }>('/auth/resend-verification');
      toast.success(translateServerMessage(res.data.message));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };
  return { resend, sending };
}

export default function VerifyBanner() {
  const { user } = useAuth();
  const { resend, sending } = useResendVerification();

  if (!user || user.emailVerified) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2.5 text-center text-sm text-amber-900">
        <MailWarning size={17} className="shrink-0" />
        <span>
          {tr('დაადასტურე ელ-ფოსტა')} (<b>{user.email}</b>){tr(' - ბმული წერილში გამოგიგზავნეთ.')}
        </span>
        <button onClick={resend} disabled={sending} className="font-semibold underline underline-offset-2 disabled:opacity-50">
          {sending ? tr('იგზავნება...') : tr('თავიდან გაგზავნა')}
        </button>
      </div>
    </div>
  );
}
