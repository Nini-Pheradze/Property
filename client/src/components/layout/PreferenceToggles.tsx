'use client';

import { Moon, Sun } from 'lucide-react';
import { useLang, useTheme } from '@/context/PreferencesContext';
import { tr } from '@/i18n/core';
import { cn } from '@/lib/format';

/** ღია / მუქი თემა */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className={cn(
        'grid h-10 w-10 place-items-center rounded-full text-slate-600 transition hover:bg-slate-50 hover:text-brand-600',
        className,
      )}
      aria-label={dark ? tr('ღია თემა') : tr('მუქი თემა')}
      title={dark ? tr('ღია თემა') : tr('მუქი თემა')}
    >
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

/** ქართული / English */
export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div className={cn('flex rounded-full border border-line bg-slate-50 p-0.5 text-xs font-bold', className)}>
      {(['ka', 'en'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={cn(
            'rounded-full px-2.5 py-1.5 transition',
            lang === l ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500 hover:text-ink',
          )}
          aria-label={l === 'ka' ? 'ქართული' : 'English'}
        >
          {l === 'ka' ? 'ქა' : 'EN'}
        </button>
      ))}
    </div>
  );
}
