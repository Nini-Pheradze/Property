/**
 * აპის საერთო მდგომარეობა: მომხმარებელი, ჩამონათვალები (meta), რჩეულები,
 * ვალუტა, ენა და თემა. ტოკენი ინახება SecureStore-ში.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { api, setApiToken } from '@/lib/api';
import { storage } from '@/lib/storage';
import { palettes, type Colors, type ThemeName } from '@/lib/theme';
import type { AccountType, Currency, Meta, User } from '@/lib/types';
import { setCurrentLang, tr, type Lang } from '@/i18n/core';

const KEYS = { token: 'property_token', lang: 'property_lang', theme: 'property_theme', currency: 'property_currency' };

export type LoginResult = { user: User } | { tempToken: string };

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  accountType: AccountType;
  agencyName?: string;
  licenseNumber?: string;
}

interface AppState {
  ready: boolean;
  user: User | null;
  meta: Meta | null;
  favorites: Set<string>;
  currency: Currency;
  lang: Lang;
  theme: ThemeName;
  colors: Colors;
  login: (email: string, password: string) => Promise<LoginResult>;
  completeTwoFactor: (tempToken: string, code: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User) => void;
  toggleFavorite: (propertyId: string) => Promise<boolean>;
  setCurrency: (c: Currency) => void;
  setLang: (l: Lang) => void;
  setTheme: (t: ThemeName) => void;
}

const AppContext = createContext<AppState | null>(null);

type AuthResponse = { token: string; user: User } | { twoFactorRequired: true; tempToken: string };

export function AppProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [ready, setReady] = useState(false);
  const [user, setUserState] = useState<User | null>(null);
  const [rawMeta, setRawMeta] = useState<Meta | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [currency, setCurrencyState] = useState<Currency>('USD');
  const [lang, setLangState] = useState<Lang>('ka');
  const [themePref, setThemePref] = useState<ThemeName | null>(null);

  // tr() ამ ენას იყენებს - ვაყენებთ სანამ შვილი კომპონენტები დაიხატება
  setCurrentLang(lang);

  const theme: ThemeName = themePref ?? (system === 'dark' ? 'dark' : 'light');

  const loadFavorites = useCallback(async () => {
    try {
      const { ids } = await api<{ ids: string[] }>('/favorites/ids');
      setFavorites(new Set(ids));
    } catch {
      setFavorites(new Set());
    }
  }, []);

  const signIn = useCallback(
    async (token: string, u: User) => {
      setApiToken(token);
      await storage.set(KEYS.token, token);
      setUserState(u);
      loadFavorites();
    },
    [loadFavorites],
  );

  // გაშვებისას: პარამეტრები, ტოკენი, ჩამონათვალები
  useEffect(() => {
    (async () => {
      const [savedLang, savedTheme, savedCurrency, token] = await Promise.all([
        storage.get(KEYS.lang),
        storage.get(KEYS.theme),
        storage.get(KEYS.currency),
        storage.get(KEYS.token),
      ]);
      if (savedLang === 'ka' || savedLang === 'en') setLangState(savedLang);
      if (savedTheme === 'light' || savedTheme === 'dark') setThemePref(savedTheme);
      if (savedCurrency === 'USD' || savedCurrency === 'GEL') setCurrencyState(savedCurrency);

      if (token) {
        setApiToken(token);
        try {
          const { user: me } = await api<{ user: User }>('/auth/me');
          setUserState(me);
          loadFavorites();
        } catch {
          setApiToken(null);
          await storage.remove(KEYS.token);
        }
      }
      setReady(true);
    })();
    api<Meta>('/meta')
      .then(setRawMeta)
      .catch(() => setRawMeta(null));
  }, [loadFavorites]);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      const res = await api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } });
      if ('twoFactorRequired' in res) return { tempToken: res.tempToken };
      await signIn(res.token, res.user);
      return { user: res.user };
    },
    [signIn],
  );

  const completeTwoFactor = useCallback(
    async (tempToken: string, code: string) => {
      const res = await api<{ token: string; user: User }>('/auth/2fa/login', {
        method: 'POST',
        body: { tempToken, code },
      });
      await signIn(res.token, res.user);
      return res.user;
    },
    [signIn],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const res = await api<{ token: string; user: User }>('/auth/register', { method: 'POST', body: input });
      await signIn(res.token, res.user);
      return res.user;
    },
    [signIn],
  );

  const logout = useCallback(async () => {
    setApiToken(null);
    await storage.remove(KEYS.token);
    setUserState(null);
    setFavorites(new Set());
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { user: me } = await api<{ user: User }>('/auth/me');
      setUserState(me);
    } catch {
      /* იგნორი */
    }
  }, []);

  const toggleFavorite = useCallback(async (propertyId: string) => {
    const { isFavorite } = await api<{ isFavorite: boolean }>(`/favorites/${propertyId}`, { method: 'POST' });
    setFavorites((prev) => {
      const next = new Set(prev);
      if (isFavorite) next.add(propertyId);
      else next.delete(propertyId);
      return next;
    });
    return isFavorite;
  }, []);

  const value = useMemo<AppState>(() => {
    // სერვერის ჩამონათვალები არჩეულ ენაზე (ქალაქები ჩვენებისას ითარგმნება)
    const map = <T extends string>(rec: Record<T, string>) =>
      Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, tr(v as string)])) as Record<T, string>;
    const meta: Meta | null = rawMeta
      ? {
          ...rawMeta,
          accountTypes: map(rawMeta.accountTypes),
          dealTypes: map(rawMeta.dealTypes),
          propertyTypes: map(rawMeta.propertyTypes),
          statuses: map(rawMeta.statuses),
          conditions: map(rawMeta.conditions),
          amenities: map(rawMeta.amenities),
          vipLevels: map(rawMeta.vipLevels),
          sortOptions: map(rawMeta.sortOptions),
        }
      : null;

    return {
      ready,
      user,
      meta,
      favorites,
      currency,
      lang,
      theme,
      colors: palettes[theme],
      login,
      completeTwoFactor,
      register,
      logout,
      refreshUser,
      setUser: setUserState,
      toggleFavorite,
      setCurrency: (c) => {
        setCurrencyState(c);
        storage.set(KEYS.currency, c);
      },
      setLang: (l) => {
        setLangState(l);
        storage.set(KEYS.lang, l);
      },
      setTheme: (t) => {
        setThemePref(t);
        storage.set(KEYS.theme, t);
      },
    };
    // lang ცვლის meta-ს თარგმანს (ამიტომაა სიაში)
  }, [ready, user, rawMeta, favorites, currency, lang, theme, login, completeTwoFactor, register, logout, refreshUser, toggleFavorite]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
