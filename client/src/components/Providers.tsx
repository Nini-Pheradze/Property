'use client';

import type { ReactNode } from 'react';
import { Toaster } from 'react-hot-toast';
import { AppProvider } from '@/context/AppContext';
import { AuthProvider } from '@/context/AuthContext';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AppProvider>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{ style: { borderRadius: '12px', fontSize: '14px' } }}
        />
      </AppProvider>
    </AuthProvider>
  );
}
