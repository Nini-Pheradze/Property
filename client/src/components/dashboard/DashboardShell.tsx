'use client';

import { tr } from '@/i18n/core';
import {
  CreditCard,
  Heart,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  Send,
  Shield,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/format';
import type { User } from '@/lib/types';

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  show: (u: User) => boolean;
}

const isSeller = (u: User) => u.accountType !== 'buyer' || u.role === 'admin';

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'მიმოხილვა', icon: <LayoutDashboard size={18} />, show: () => true },
  { href: '/my-properties', label: 'ჩემი განცხადებები', icon: <LayoutGrid size={18} />, show: isSeller },
  { href: '/dashboard/inquiries', label: 'შემოსული მოთხოვნები', icon: <Inbox size={18} />, show: isSeller },
  { href: '/dashboard/requests', label: 'ჩემი მოთხოვნები', icon: <Send size={18} />, show: () => true },
  { href: '/favorites', label: 'რჩეულები', icon: <Heart size={18} />, show: () => true },
  { href: '/dashboard/payments', label: 'გადახდები', icon: <CreditCard size={18} />, show: isSeller },
  { href: '/profile', label: 'პროფილი და უსაფრთხოება', icon: <UserRound size={18} />, show: () => true },
  { href: '/admin', label: 'ადმინ-პანელი', icon: <Shield size={18} />, show: (u) => u.role === 'admin' },
];

export function panelTitle(u: User) {
  if (u.role === 'admin') return tr('ადმინისტრატორი');
  if (u.accountType === 'agent') return tr('აგენტის პანელი');
  if (u.accountType === 'owner') return tr('მესაკუთრის პანელი');
  return tr('მომხმარებლის პანელი');
}

function Sidebar() {
  const { user } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  return (
    <aside className="lg:w-64 lg:shrink-0">
      <div className="card p-3 lg:sticky lg:top-20">
        <div className="mb-2 flex items-center gap-3 border-b border-line px-2 pb-3 pt-1">
          {user.avatar ? (
            <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full object-cover" />
          ) : (
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">
              {user.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-brand-700">{panelTitle(user)}</p>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {NAV.filter((n) => n.show(user)).map((n) => {
            const active = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  active ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-ink',
                )}
              >
                {n.icon}
                {tr(n.label)}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

/** ყველა პანელის გვერდის საერთო ჩარჩო: მარცხნივ მენიუ, მარჯვნივ შიგთავსი */
export default function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <div className="container-page flex flex-col gap-6 py-8 lg:flex-row">
        <Sidebar />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </RequireAuth>
  );
}
