'use client';

import { GoogleOAuthProvider } from '@react-oauth/google';
import type { ReactNode } from 'react';
import { Toaster } from 'react-hot-toast';
import { AppProvider } from '@/context/AppContext';
import { AuthProvider } from '@/context/AuthContext';
import { PreferencesProvider } from '@/context/PreferencesContext';

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

export default function Providers({ children }: { children: ReactNode }) {
  const content = (
    <AuthProvider>
      <AppProvider>
        <PreferencesProvider>{children}</PreferencesProvider>
        <Toaster position="top-center" toastOptions={{
            style: { borderRadius: '12px', fontSize: '14px', background: 'var(--color-surface)', color: 'var(--color-ink)' },
          }} />
      </AppProvider>
    </AuthProvider>
  );

  // Google-ის ღილაკს GoogleOAuthProvider სჭირდება (მხოლოდ თუ Client ID მითითებულია)
  return GOOGLE_CLIENT_ID ? <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{content}</GoogleOAuthProvider> : content;
}
