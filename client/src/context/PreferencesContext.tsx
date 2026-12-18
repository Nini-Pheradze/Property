'use client';

/**
 * მომხმარებლის არჩევანი: ენა (ქართული / English) და თემა (ღია / მუქი).
 * ორივე ინახება localStorage-ში. ენის შეცვლისას გვერდი თავიდან იხატება ახალ ენაზე.
 */
import { Fragment, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { LANG_KEY, setCurrentLang, type Lang } from '@/i18n/core';

import { THEME_KEY, type Theme } from '@/lib/theme';

const listeners = new Set<() => void>();
function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener('storage', callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', callback);
  };
}
const notify = () => listeners.forEach((l) => l());

function read<T extends string>(key: string, fallback: T, allowed: readonly T[]): T {
  try {
    const value = localStorage.getItem(key) as T | null;
    return value && allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private რეჟიმი - უბრალოდ არ დაიმახსოვრებს */
  }
  notify();
}

const readLang = () => read<Lang>(LANG_KEY, 'ka', ['ka', 'en']);
const readTheme = () => read<Theme>(THEME_KEY, 'light', ['light', 'dark']);

export function useLang() {
  const lang = useSyncExternalStore(subscribe, readLang, () => 'ka' as Lang);
  return { lang, setLang: (l: Lang) => write(LANG_KEY, l) };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'light' as Theme);
  return { theme, setTheme: (t: Theme) => write(THEME_KEY, t) };
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  const { theme } = useTheme();

  // tr() ამ ენას გამოიყენებს შვილი კომპონენტების დახატვისას
  setCurrentLang(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // key: ენის შეცვლისას ყველა კომპონენტი ახალ ენაზე დაიხატება
  return <Fragment key={lang}>{children}</Fragment>;
}
