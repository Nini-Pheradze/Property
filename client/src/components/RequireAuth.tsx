'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { PageLoader } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

/** გვერდს მხოლოდ შესულ მომხმარებელს აჩვენებს (admin=true - მხოლოდ ადმინს) */
export default function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    else if (admin && user.role !== 'admin') router.replace('/');
  }, [user, loading, admin, router]);

  if (loading || !user || (admin && user.role !== 'admin')) return <PageLoader />;
  return <>{children}</>;
}
