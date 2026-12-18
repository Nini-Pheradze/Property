'use client';

/**
 * საერთო მონაცემები მთელი საიტისთვის:
 *  - meta: ჩამონათვალები ქართულად (GET /api/meta)
 *  - currency: ₾ / $ გადამრთველი (ინახება localStorage-ში)
 *  - favorites: რჩეულების id-ები და გულის ღილაკი
 */
import { getLang, tr } from '@/i18n/core';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '@/lib/api';
import type { Currency, Meta } from '@/lib/types';
import { useAuth } from './AuthContext';

interface AppContextValue {
  meta: Meta | null;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  favoriteIds: Set<string>;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

// ---------- ვალუტა: localStorage + ყველა კომპონენტის ავტომატური განახლება ----------
const CURRENCY_KEY = 'property_currency';
const currencyListeners = new Set<() => void>();

function subscribeCurrency(callback: () => void) {
  currencyListeners.add(callback);
  window.addEventListener('storage', callback);
  return () => {
    currencyListeners.delete(callback);
    window.removeEventListener('storage', callback);
  };
}
const readCurrency = (): Currency => (localStorage.getItem(CURRENCY_KEY) === 'GEL' ? 'GEL' : 'USD');
const serverCurrency = (): Currency => 'USD';

const EMPTY = new Set<string>();

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const [meta, setMeta] = useState<Meta | null>(null);
  const currency = useSyncExternalStore(subscribeCurrency, readCurrency, serverCurrency);
  // რჩეულები ინახება მომხმარებლის id-სთან ერთად, რომ გასვლისას ავტომატურად "გასუფთავდეს"
  const [favorites, setFavorites] = useState<{ userId: string | null; ids: Set<string> }>({
    userId: null,
    ids: EMPTY,
  });

  useEffect(() => {
    api
      .get<Meta>('/meta')
      .then((res) => setMeta(res.data))
      .catch(() => toast.error(tr('სერვერთან დაკავშირება ვერ მოხერხდა')));
  }, []);

  useEffect(() => {
    if (!user) return;
    api
      .get<{ ids: string[] }>('/favorites/ids')
      .then((res) => setFavorites({ userId: user.id, ids: new Set(res.data.ids) }))
      .catch(() => {});
  }, [user]);

  const favoriteIds = user && favorites.userId === user.id ? favorites.ids : EMPTY;

  const setCurrency = useCallback((c: Currency) => {
    localStorage.setItem(CURRENCY_KEY, c);
    currencyListeners.forEach((listener) => listener());
  }, []);

  const isFavorite = useCallback((id: string) => favoriteIds.has(id), [favoriteIds]);

  const toggleFavorite = useCallback(
    async (id: string) => {
      if (!user) {
        toast(tr('რჩეულებში დასამატებლად შედი სისტემაში'));
        router.push('/login');
        return;
      }
      try {
        const res = await api.post<{ isFavorite: boolean }>(`/favorites/${id}`);
        setFavorites((prev) => {
          const ids = new Set(prev.ids);
          if (res.data.isFavorite) ids.add(id);
          else ids.delete(id);
          return { userId: user.id, ids };
        });
        toast.success(res.data.isFavorite ? tr('დაემატა რჩეულებში') : tr('წაიშალა რჩეულებიდან'));
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
    },
    [user, router],
  );

  const value = useMemo(
    () => ({ meta, currency, setCurrency, favoriteIds, isFavorite, toggleFavorite }),
    [meta, currency, setCurrency, favoriteIds, isFavorite, toggleFavorite],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// სერვერი ჩამონათვალებს ქართულად აბრუნებს - არჩეულ ენაზე ვთარგმნით (ქალაქების სახელები
// მნიშვნელობებადაც გამოიყენება, ამიტომ მათ ადგილზე, ჩვენებისას ვთარგმნით)
let metaCache: { source: Meta; lang: string; result: Meta } | null = null;
function translateMeta(source: Meta | null): Meta | null {
  if (!source) return null;
  if (metaCache?.source === source && metaCache.lang === getLang()) return metaCache.result;
  const map = <T extends string>(rec: Record<T, string>) =>
    Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, tr(v as string)])) as Record<T, string>;
  const result: Meta = {
    ...source,
    accountTypes: map(source.accountTypes),
    dealTypes: map(source.dealTypes),
    propertyTypes: map(source.propertyTypes),
    statuses: map(source.statuses),
    conditions: map(source.conditions),
    amenities: map(source.amenities),
    vipLevels: map(source.vipLevels),
    sortOptions: map(source.sortOptions),
  };
  metaCache = { source, lang: getLang(), result };
  return result;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return { ...ctx, meta: translateMeta(ctx.meta) };
}
