'use client';

import { tr } from '@/i18n/core';
import { ChevronDown, Heart, LayoutDashboard, LayoutGrid, LogOut, Menu, Plus, Shield, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/format';
import Logo from './Logo';
import { LanguageSwitch, ThemeToggle } from './PreferenceToggles';

const NAV = [
  { href: '/properties?dealType=sale', label: 'იყიდება' },
  { href: '/properties?dealType=rent', label: 'ქირავდება' },
  { href: '/properties?dealType=daily', label: 'დღიურად' },
  { href: '/properties?propertyType=commercial', label: 'კომერციული' },
  { href: '/agents', label: 'აგენტები' },
];

function CurrencySwitch() {
  const { currency, setCurrency } = useApp();
  return (
    <div className="flex rounded-full border border-line bg-slate-50 p-0.5 text-sm font-semibold">
      {(['GEL', 'USD'] as const).map((c) => (
        <button
          key={c}
          onClick={() => setCurrency(c)}
          className={cn(
            'rounded-full px-3 py-1 transition',
            currency === c ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500 hover:text-ink',
          )}
        >
          {c === 'GEL' ? '₾' : '$'}
        </button>
      ))}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  if (!user) return null;

  const item = 'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50';

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 text-sm font-medium hover:border-slate-300"
      >
        {user.avatar ? (
          <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">
            {user.name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="hidden max-w-28 truncate 2xl:block">{user.name}</span>
        <ChevronDown size={16} className="text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-line bg-surface p-2 shadow-xl">
          <div className="border-b border-line px-3 pb-2 pt-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <div className="pt-1" onClick={() => setOpen(false)}>
            <Link href="/dashboard" className={item}>
              <LayoutDashboard size={16} /> {tr('პანელი')}
            </Link>
            {(user.accountType !== 'buyer' || user.role === 'admin') && (
              <Link href="/my-properties" className={item}>
                <LayoutGrid size={16} /> {tr('ჩემი განცხადებები')}
              </Link>
            )}
            <Link href="/favorites" className={item}>
              <Heart size={16} /> {tr('რჩეულები')}
            </Link>
            <Link href="/profile" className={item}>
              <UserRound size={16} /> {tr('პროფილი')}
            </Link>
            {user.role === 'admin' && (
              <Link href="/admin" className={item}>
                <Shield size={16} /> {tr('ადმინ-პანელი')}
              </Link>
            )}
            <button
              onClick={() => {
                logout();
                router.push('/');
              }}
              className={cn(item, 'w-full text-rose-600 hover:bg-rose-50')}
            >
              <LogOut size={16} /> {tr('გასვლა')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const { user, loading } = useAuth();
  const { favoriteIds } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-6">
        <Logo />

        <nav className="hidden items-center gap-1 xl:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
            >
              {tr(n.label)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 xl:flex">
            <LanguageSwitch />
            <CurrencySwitch />
          </div>
          <ThemeToggle />

          <Link
            href="/favorites"
            className="relative grid h-10 w-10 place-items-center rounded-full text-slate-600 hover:bg-slate-50 hover:text-rose-500"
            aria-label={tr('რჩეულები')}
          >
            <Heart size={20} />
            {favoriteIds.size > 0 && (
              <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {favoriteIds.size}
              </span>
            )}
          </Link>

          {!loading &&
            (user ? (
              <UserMenu />
            ) : (
              <Link href="/login" className="btn-ghost hidden sm:inline-flex">
                <UserRound size={18} /> {tr('შესვლა')}
              </Link>
            ))}

          <Link href="/add" className="btn-primary hidden whitespace-nowrap sm:inline-flex">
            <Plus size={18} />
            <span>
              <span className="hidden 2xl:inline">{tr('განცხადების დამატება')}</span>
              <span className="2xl:hidden">{tr('დამატება')}</span>
            </span>
          </Link>

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-slate-50 xl:hidden"
            aria-label={tr('მენიუ')}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* მობილური მენიუ */}
      {mobileOpen && (
        <div className="border-t border-line bg-surface xl:hidden" onClick={() => setMobileOpen(false)}>
          <div className="container-page flex flex-col gap-1 py-3">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2.5 font-medium hover:bg-slate-50">
                {tr(n.label)}
              </Link>
            ))}
            <div className="my-2 flex items-center justify-between px-3" onClick={(e) => e.stopPropagation()}>
              <span className="text-sm text-muted">{tr('ვალუტა')}</span>
              <CurrencySwitch />
            </div>
            <div className="mb-2 flex items-center justify-between px-3" onClick={(e) => e.stopPropagation()}>
              <span className="text-sm text-muted">{tr('ენა')}</span>
              <LanguageSwitch />
            </div>
            {!user && (
              <Link href="/login" className="btn-outline">
                {tr('შესვლა')}
              </Link>
            )}
            <Link href="/add" className="btn-primary">
              <Plus size={18} /> {tr('განცხადების დამატება')}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
